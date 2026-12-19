import { memo, useMemo } from 'react';
import { QuadraticBezierLine } from '@react-three/drei';
import { CircleCheck, ClipboardList, Clock, TriangleAlert } from 'lucide-react';
import type { Facility, Task, TaskStatus } from '../contracts/types';
import { toScene } from '../geo/projection';
import { TASK_COLOR } from '../theme';
import { SelectionHalo, useMarkerEvents, type MarkerProps } from './shared';

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  proposed: 'Proposed',
  approved: 'Approved',
  assigned: 'Assigned',
  accepted: 'Accepted',
  inProgress: 'In progress',
  blocked: 'Blocked',
  completed: 'Completed',
  verified: 'Verified',
  cancelled: 'Cancelled',
};

export function TaskStatusIcon({ status, color }: { status: TaskStatus; color: string }) {
  if (status === 'verified' || status === 'completed') return <CircleCheck size={12} color={color} aria-hidden />;
  if (status === 'blocked') return <TriangleAlert size={12} color={color} aria-hidden />;
  if (status === 'inProgress') return <Clock size={12} color={color} aria-hidden />;
  return <ClipboardList size={12} color={color} aria-hidden />;
}

export const TaskMarker = memo(function TaskMarker({
  task,
  facility,
  selected,
  hovered,
  animate,
}: MarkerProps & { task: Task; facility: Facility | null }) {
  const p = toScene(task.location);
  const color = TASK_COLOR[task.status];
  const events = useMarkerEvents(task.id);
  const proposed = task.status === 'proposed';
  // Offset tasks slightly so they don't sit inside an incident pin at the same spot.
  const ox = 0.9;
  const route = useMemo(() => {
    if (!facility) return null;
    const f = toScene(facility.location);
    const start: [number, number, number] = [p.x + ox, 0.4, p.z];
    const end: [number, number, number] = [f.x, 0.4, f.z];
    const dist = Math.hypot(f.x - p.x, f.z - p.z);
    const mid: [number, number, number] = [(p.x + f.x) / 2, Math.min(18, dist * 0.25), (p.z + f.z) / 2];
    return { start, end, mid };
  }, [facility, p.x, p.z]);

  return (
    <group>
      <group position={[p.x + ox, 0.06, p.z]}>
        <group {...events}>
          <mesh position-y={0.7}>
            <cylinderGeometry args={[0.025, 0.025, 1.4, 6]} />
            <meshBasicMaterial color={color} transparent opacity={0.6} />
          </mesh>
          <mesh position-y={1.55} scale={selected || hovered ? 1.25 : 1}>
            <octahedronGeometry args={[0.26]} />
            {proposed ? (
              <meshBasicMaterial color={color} wireframe />
            ) : (
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
            )}
          </mesh>
          <mesh position-y={0.9} visible={false}>
            <cylinderGeometry args={[0.45, 0.45, 2, 6]} />
            <meshBasicMaterial />
          </mesh>
        </group>
        {selected ? <SelectionHalo animate={animate} radius={0.9} color={color} /> : null}
      </group>
      {route && (selected || hovered) ? (
        <QuadraticBezierLine start={route.start} end={route.end} mid={route.mid} color={color} lineWidth={2} dashed dashSize={1.2} gapSize={0.8} transparent opacity={0.9} />
      ) : null}
    </group>
  );
});
