import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SIMULATED_SCENE } from '../mock/simulatedScene';
import { actions, viewerStore } from '../state/store';
import { DetailPanel } from './DetailPanel';
import { LayerPanel } from './LayerPanel';

beforeEach(() => {
  act(() => {
    actions.setScene(SIMULATED_SCENE, 'simulated', 0);
    actions.setLayers({ incidents: true, sensors: true, facilities: true, tasks: true, riskZones: true, equipment: true });
    actions.select(null);
  });
});
afterEach(cleanup);

describe('LayerPanel', () => {
  it('toggles a layer through its switch', () => {
    render(<LayerPanel />);
    const toggle = screen.getAllByRole('switch')[0]!;
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(toggle);
    expect(viewerStore.getState().layers.incidents).toBe(false);
    expect(toggle.getAttribute('aria-checked')).toBe('false');
  });

  it('labels equipment as simulated only', () => {
    render(<LayerPanel />);
    expect(screen.getByText('Simulated only')).toBeTruthy();
  });
});

describe('DetailPanel', () => {
  it('renders nothing without a selection', () => {
    const { container } = render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(container.textContent).toBe('');
  });

  it('shows incident details with simulated source and advisory confidence', () => {
    act(() => actions.select('incident-3'));
    render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(screen.getByRole("heading", { name: "Mixed C&D debris" })).toBeTruthy();
    expect(screen.getAllByText(/Simulated/).length).toBeGreaterThan(0);
    expect(screen.getByText('0.87')).toBeTruthy();
  });

  it('shows "Insufficient data" for an offline sensor, never zero', () => {
    const offline = SIMULATED_SCENE.sensors.find((s) => s.readings.every((r) => r.value === null))!;
    act(() => actions.select(offline.id));
    render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(screen.getAllByText('Insufficient data').length).toBeGreaterThan(0);
  });

  it('offers "Open record" only for server records', () => {
    act(() => actions.select('incident-3'));
    render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(screen.queryByText('Open record')).toBeNull();
    cleanup();
    act(() => {
      actions.setScene(SIMULATED_SCENE, 'server', 0);
      actions.select('incident-3');
    });
    render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(screen.getByText('Open record')).toBeTruthy();
    cleanup();
    act(() => actions.select('sensor-1'));
    render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(screen.queryByText('Open record')).toBeNull();
  });

  it('starts and stops a simulated C&D device in the viewer only', () => {
    const devices = SIMULATED_SCENE.equipment.filter((e) =>
      ['waterSprinkler', 'conveyorBelt', 'mobileShredder', 'wasteCrusher'].includes(e.type),
    );
    expect(devices).toHaveLength(4);
    expect(devices.every((d) => d.dataSource === 'simulated')).toBe(true);

    act(() => actions.select('equipment-8'));
    render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(screen.getByText('Visual simulation. No command is sent to any real equipment.')).toBeTruthy();
    expect(screen.getByText('Running (simulated)')).toBeTruthy();

    const toggle = screen.getByRole('button', { name: 'Stop animation' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(toggle);
    expect(viewerStore.getState().equipmentRunning['equipment-8']).toBe(false);
    expect(screen.getByText('Stopped')).toBeTruthy();
    // The record itself is untouched; only the viewer override changes.
    expect(viewerStore.getState().scene.equipment.find((e) => e.id === 'equipment-8')!.state).toBe('active');

    fireEvent.click(screen.getByRole('button', { name: 'Start animation' }));
    expect(viewerStore.getState().equipmentRunning['equipment-8']).toBe(true);
  });

  it('offers no start/stop for equipment without an animation', () => {
    act(() => actions.select('equipment-3'));
    render(<DetailPanel />, { wrapper: MemoryRouter });
    expect(screen.queryByRole('button', { name: /animation/ })).toBeNull();
  });

  it('closes via the close button', () => {
    act(() => actions.select('facility-1'));
    render(<DetailPanel />, { wrapper: MemoryRouter });
    fireEvent.click(screen.getByLabelText('Close details'));
    expect(viewerStore.getState().selectedId).toBeNull();
  });
});
