import { z } from "zod"

export const resourceSchema = z.object({
  title: z.string().min(1, "Resource title is required").max(200),
  type: z.enum(["VIDEO", "PDF", "READING", "LINK", "ASSIGNMENT"]),
  url: z.string().default(""),
  content: z.string().optional(),
  duration: z.number().int().positive().optional().nullable(),
  orderIndex: z.number().int().min(0),
}).superRefine((data, ctx) => {
  // URL is required for VIDEO, PDF, LINK — optional for READING and ASSIGNMENT
  if (["VIDEO", "PDF", "LINK"].includes(data.type)) {
    try {
      new URL(data.url)
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A valid URL is required for this resource type",
        path: ["url"],
      })
    }
  }
})

export const lessonSchema = z.object({
  title: z.string().min(1, "Lesson title is required").max(200),
  description: z.string().max(2000).optional().default(""),
  orderIndex: z.number().int().min(0),
  resources: z.array(resourceSchema).default([]),
})

export const moduleSchema = z.object({
  title: z.string().min(1, "Chapter title is required").max(200),
  description: z.string().max(1000).optional().default(""),
  orderIndex: z.number().int().min(0),
  lessons: z.array(lessonSchema).min(1, "Each chapter must have at least one lesson"),
})

export const createCourseSchema = z.object({
  title: z.string().min(1, "Course title is required").max(300),
  description: z.string().min(1, "Description is required").max(5000),
  department: z.string().max(200).optional().default(""),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
  imageUrl: z.string().max(500).optional().nullable(),
  modules: z.array(moduleSchema).min(1, "Course must have at least one chapter"),
  isPublished: z.boolean().optional().default(false),
})

export const updateCourseSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  description: z.string().min(1).max(5000).optional(),
  department: z.string().max(200).optional(),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]).optional().nullable(),
  imageUrl: z.string().max(500).optional().nullable(),
  isPublished: z.boolean().optional(),
  modules: z.array(moduleSchema).min(1).optional(),
})
