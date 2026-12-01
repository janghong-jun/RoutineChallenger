import { Routine, RoutineDayOrder } from '@routine-challenger/types';

/** Apply the latest saved order on or before a date, keeping newly added routines at the end. */
export function resolveRoutineOrder(
  routines: Routine[],
  date: string,
  dayOrders: RoutineDayOrder[]
): Routine[] {
  const latestOrder = dayOrders
    .filter(order => order.date <= date)
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  if (!latestOrder) return routines;

  const routineById = new Map(routines.map(routine => [routine.id, routine]));
  const orderedRoutines = latestOrder.routineIds.flatMap(id => {
    const routine = routineById.get(id);
    return routine ? [routine] : [];
  });
  const orderedIds = new Set(latestOrder.routineIds);

  return [...orderedRoutines, ...routines.filter(routine => !orderedIds.has(routine.id))];
}
