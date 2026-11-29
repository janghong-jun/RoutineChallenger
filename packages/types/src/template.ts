import { CreateRoutineInput, DayOfWeek, RoutineIconName } from './routine';

export interface BuiltInRoutineTemplate extends CreateRoutineInput {
  templateId: string;
  iconName: RoutineIconName;
  targetUnit: string;
  targetDaysOfWeek: DayOfWeek[];
  recommendedTimeOfDay?: string;
}

export interface UserRoutineTemplate extends CreateRoutineInput {
  templateId: string;
  iconName: RoutineIconName;
  targetUnit: string;
  targetDaysOfWeek: DayOfWeek[];
  createdAt: string;
  updatedAt: string;
}

export interface BuiltInRoutineTemplate extends CreateRoutineInput {
  templateId: string;
  iconName: RoutineIconName;
  targetUnit: string;
  targetDaysOfWeek: DayOfWeek[];
  recommendedTimeOfDay?: string;
}
