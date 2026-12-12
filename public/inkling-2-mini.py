# Databricks notebook source
# MAGIC %md
# MAGIC # Inkling 2 Mini on Databricks
# MAGIC Reference notebook, 13 Dec 2026. Not tested on a live GPU.
# MAGIC Use a fresh AI Runtime Standard v6 session with an H100 and compatible drivers.
# MAGIC Run cells in order. GPU time is billable. The model download is about 20 GB.
# MAGIC Registration and endpoint creation are disabled unless explicitly enabled below.
# MAGIC Article https://praneeth16.github.io/blog/looped-transformers-part-2/

# COMMAND ----------

# MAGIC %uv pip install "vllm==0.35.0" "mlflow>=3.12" "databricks-sdk>=0.102.0" huggingface_hub requests

# COMMAND ----------

# Check the environment before downloading anything.
import sys, time, json, subprocess, tempfile, os, signal
from importlib.metadata import version
from pathlib import Path
import requests
from huggingface_hub import HfApi, snapshot_download

for name in ("vllm", "torch", "mlflow", "databricks-sdk"):
    print(name, version(name))
subprocess.run(["nvidia-smi"], check=True)
repo = "thinkingmachines/Inkling-2-Mini"
revision = HfApi().model_info(repo).sha
print("Model revision", revision)
root = Path(tempfile.mkdtemp(prefix="mini-", dir="/tmp"))
weights = root / "inkling-2-mini"
snapshot_download(repo, revision=revision, local_dir=str(weights))

# COMMAND ----------

# Use a synthetic invoice with a known answer.
prompt = (
    "Invoice 1048. Order total USD 1,250.00. Deposit paid USD 300.00. "
    "Return only a JSON object with exactly two keys: invoice_id "
    "(string) and balance_cents (integer, unpaid amount in US cents)."
)
expected = {"invoice_id": "1048", "balance_cents": 95000}

def check(text, finish):
    if finish != "stop":
        return "incomplete"
    try:
        parsed = json.loads(text)
    except (TypeError, ValueError):
        return "invalid JSON"
    if not isinstance(parsed, dict) or set(parsed) != set(expected):
        return "wrong keys"
    if type(parsed["balance_cents"]) is not int or type(parsed["invoice_id"]) is not str:
        return "wrong type"
    return "pass" if parsed == expected else "wrong value"

# COMMAND ----------

# Serve locally, wait for readiness, warm up once, then time a second request.
# Both server commands use the same artifact directory name and model flags.
import shlex
args = [
    "-u", "-m", "vllm.entrypoints.openai.api_server",
    "--model", weights.name, "--served-model-name", weights.name,
    "--reasoning-parser", "inkling", "--max-model-len", "8192",
    "--tensor-parallel-size", "1",
]
url = "http://127.0.0.1:3000"
payload = {
    "model": weights.name, "messages": [{"role":"user", "content":prompt}],
    "temperature": 0, "max_tokens": 1024,
}
log = root / "server.log"
print("Server log", log)
local_passed = False
with log.open("w") as stream:
    proc = subprocess.Popen(
        [sys.executable, *args, "--host", "127.0.0.1", "--port", "3000"],
        cwd=root, stdout=stream, stderr=subprocess.STDOUT, start_new_session=True,
    )
    try:
        deadline = time.monotonic() + 1200
        while time.monotonic() < deadline:
            if proc.poll() is not None:
                raise RuntimeError(f"Server exited. Inspect {log}")
            try:
                if requests.get(url + "/health", timeout=3).status_code == 200:
                    break
            except requests.RequestException:
                pass
            time.sleep(3)
        else:
            raise TimeoutError(f"Server never became ready. Inspect {log}")
        for label in ["warm-up", "timed"]:
            start = time.perf_counter()
            r = requests.post(url + "/v1/chat/completions", json=payload, timeout=300)
            elapsed = time.perf_counter() - start
            r.raise_for_status()
            result = r.json()
            choice = result["choices"][0]
            text = choice["message"].get("content")
            verdict = check(text, choice["finish_reason"])
            print(label, verdict, round(elapsed, 3), "seconds", result.get("usage"))
            print(text)
            if label == "timed":
                local_passed = verdict == "pass"
    finally:
        if proc.poll() is None:
            os.killpg(proc.pid, signal.SIGTERM)
            try:
                proc.wait(timeout=45)
            except subprocess.TimeoutExpired:
                os.killpg(proc.pid, signal.SIGKILL)
                proc.wait()

# COMMAND ----------

# Optional. Set the full Unity Catalog name to register from this AI Runtime session.
uc_name = ""  # e.g. catalog.schema.inkling_mini
registered = None
if uc_name:
    if not local_passed:
        raise RuntimeError("Resolve the local test failure before registering.")
    import mlflow
    from mlflow.pyfunc.model import ChatCompletionResponse, ChatModel
    mlflow.set_registry_uri("databricks-uc")

    class ServingWrapper(ChatModel):
        def predict(self, context, messages, params=None):
            # The serving entrypoint below runs inference, not this wrapper.
            return ChatCompletionResponse.from_dict({"choices": []})

    command = shlex.join(["python", *args, "--host", "0.0.0.0", "--port", "8080"])
    with mlflow.start_run():
        mlflow.log_param("model_revision", revision)
        artifact = mlflow.pyfunc.log_model(
            name=weights.name, python_model=ServingWrapper(),
            artifacts={"model_dir": str(weights)},
            metadata={"task": "llm/v1/chat", "entrypoint": command},
        )
        registered = mlflow.register_model(
            artifact.model_uri, uc_name, env_pack="databricks_model_serving"
        )
        print(registered.name, registered.version)

# COMMAND ----------

# Optional. Creating this AWS endpoint incurs continuing charges, even when idle.
# Set an unused name only after confirming capacity, access, budget and deletion plans.
endpoint = ""
if endpoint:
    if registered is None:
        raise RuntimeError("Register a tested model version first.")
    from databricks.sdk import WorkspaceClient
    from databricks.sdk.service.serving import (
        EndpointCoreConfigInput, ServedEntityInput, ServingModelWorkloadType,
        ChatMessage, ChatMessageRole,
    )
    w = WorkspaceClient()
    served = ServedEntityInput(
        entity_name=registered.name, entity_version=str(registered.version),
        workload_type=ServingModelWorkloadType.GPU_XLARGE,
        workload_size="Small", scale_to_zero_enabled=False,
    )
    w.serving_endpoints.create_and_wait(
        name=endpoint, config=EndpointCoreConfigInput(name=endpoint, served_entities=[served]),
    )
    reply = w.serving_endpoints.query(
        name=endpoint, messages=[ChatMessage(role=ChatMessageRole.USER, content=prompt)],
        temperature=0, max_tokens=1024,
    )
    choice = reply.as_dict()["choices"][0]
    print(check(choice["message"].get("content"), choice.get("finish_reason")))
    print(choice["message"].get("content"))
    print("Remove the pilot endpoint in Serving when finished:", endpoint)

# COMMAND ----------

# MAGIC %md
# MAGIC Check Serving even if endpoint creation times out. Remove the pilot endpoint
# MAGIC after testing and stop GPU compute. The local weights remain until session cleanup.
# MAGIC Review https://docs.databricks.com/aws/en/machine-learning/model-serving/serve-custom-llms
