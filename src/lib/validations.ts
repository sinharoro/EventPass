import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const eventSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  eventDate: z.string().min(1, "Event date is required"),
  attendanceOpen: z.string().min(1, "Attendance open time is required"),
  attendanceClose: z.string().min(1, "Attendance close time is required"),
  requiredForClearance: z.boolean().default(false),
});

export const studentSchema = z.object({
  studentId: z.string().min(1, "Student ID is required"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  course: z.string().optional(),
  yearLevel: z.string().optional(),
  section: z.string().optional(),
});

export const studentEditSchema = z.object({
  studentId: z.string().min(1, "Student ID is required"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email"),
  password: z.string().optional(),
  course: z.string().optional(),
  yearLevel: z.string().optional(),
  section: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type EventInput = z.infer<typeof eventSchema>;
export type StudentInput = z.infer<typeof studentSchema>;
export type StudentEditInput = z.infer<typeof studentEditSchema>;
