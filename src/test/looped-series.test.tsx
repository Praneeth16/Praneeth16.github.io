import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import Part1EvolutionStepper from '../components/looped/Part1EvolutionStepper';
import Part2ArchitectureStepper from '../components/looped/Part2ArchitectureStepper';
import DatabricksCostExplorer from '../components/looped/DatabricksCostExplorer';
import InteractiveLoopPlate from '../components/looped/InteractiveLoopPlate';
import HomeSeriesTransect from '../components/home/HomeSeriesTransect';

test('InteractiveLoopPlate lets readers inspect blocks and switch pass phases', async () => {
  const user = userEvent.setup();
  render(<InteractiveLoopPlate />);
  expect(screen.getByRole('heading', { name: /Cross-pass gate g/i })).toBeTruthy();

  await user.click(screen.getByRole('button', { name: 'MoE / FFN' }));
  expect(screen.getByText(/Shared top-8 of 128 NVFP4 experts/i)).toBeTruthy();

  await user.click(screen.getByRole('tab', { name: 'coda' }));
  expect(screen.getByText(/Layers 18 to 23 run once/i)).toBeTruthy();
});

test('HomeSeriesTransect switches between Part 1 and Part 2', async () => {
  const user = userEvent.setup();
  render(<HomeSeriesTransect />);
  expect(screen.getByText(/Read Part 1: Architecture breakdown/i)).toBeTruthy();

  await user.click(screen.getByRole('radio', { name: 'Part 2: Databricks AIR' }));
  expect(screen.getByText(/Read Part 2: Databricks AIR field guide/i)).toBeTruthy();
});

test('Part1EvolutionStepper switches modes via segmented control', async () => {
  const user = userEvent.setup();
  render(<Part1EvolutionStepper />);
  expect(screen.getByText(/12 = 6 Enc \+ 6 Dec/)).toBeTruthy();

  await user.click(screen.getByRole('radio', { name: 'ALBERT (12x reuse)' }));
  expect(screen.getByText(/12 visits from 1 layer/)).toBeTruthy();
  expect(screen.getByText(/12x less layer VRAM, 1x FLOPs/)).toBeTruthy();
});

test('Part2ArchitectureStepper toggles Goodfire d_2027 lens and switches to Model A vs B race', async () => {
  const user = userEvent.setup();
  render(<Part2ArchitectureStepper />);
  expect(screen.getByText(/48 = 6 \+ 3 x 12 \+ 6/)).toBeTruthy();

  const lensToggle = screen.getByRole('checkbox', { name: /Goodfire d_2027 lens/i });
  await user.click(lensToggle);
  expect(screen.getByText(/Goodfire lens active/i)).toBeTruthy();

  await user.click(screen.getByRole('radio', { name: 'Model A vs Model B race' }));
  expect(screen.getByText(/Model A: four distinct blocks/i)).toBeTruthy();
  expect(screen.getByText(/Model B: one shared block looped four times/i)).toBeTruthy();
});

test('DatabricksCostExplorer matches verified extraction, Q&A, and routing cost numbers', async () => {
  const user = userEvent.setup();
  render(<DatabricksCostExplorer />);
  expect(screen.getByText('$8.67 / 1k')).toBeTruthy();
  expect(screen.getByText('$3.21 / 1k')).toBeTruthy();

  await user.click(screen.getByRole('radio', { name: 'Ticket routing (control)' }));
  expect(screen.getByText('$1.03 / 1k')).toBeTruthy();
  expect(screen.getByText('$1.43 / 1k')).toBeTruthy();
  expect(screen.getByText(/Baseline wins by/i)).toBeTruthy();

  await user.click(screen.getByRole('radio', { name: 'Short doc Q&A' }));
  expect(screen.getByText('$9.60 / 1k')).toBeTruthy();
  expect(screen.getByText('$4.57 / 1k')).toBeTruthy();
});
