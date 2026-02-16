import { PrismaClient } from "@prisma/client"
import { SEED_COURSES } from "../src/lib/ocw"

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding database with MIT OCW courses...")

  for (const courseData of SEED_COURSES) {
    // Check if course already exists
    const existing = await prisma.course.findUnique({
      where: { ocwId: courseData.ocwId },
    })

    if (existing) {
      console.log(`Course ${courseData.courseNumber} already exists, skipping...`)
      continue
    }

    console.log(`Creating course: ${courseData.courseNumber} - ${courseData.title}`)

    await prisma.course.create({
      data: {
        ocwId: courseData.ocwId,
        title: courseData.title,
        description: courseData.description,
        department: courseData.department,
        courseNumber: courseData.courseNumber,
        sourceUrl: courseData.sourceUrl,
        difficulty: courseData.difficulty,
        imageUrl: courseData.imageUrl,
        modules: {
          create: courseData.modules.map((module) => ({
            title: module.title,
            description: module.description,
            orderIndex: module.orderIndex,
            lessons: {
              create: module.lessons.map((lesson) => ({
                title: lesson.title,
                description: lesson.description,
                orderIndex: lesson.orderIndex,
                resources: {
                  create: lesson.resources.map((resource) => ({
                    type: resource.type,
                    title: resource.title,
                    url: resource.url,
                    duration: resource.duration,
                    orderIndex: resource.orderIndex,
                  })),
                },
              })),
            },
          })),
        },
      },
    })

    console.log(`  Created ${courseData.modules.length} modules`)
  }

  console.log("\nSeeding complete!")

  // Print summary
  const courseCount = await prisma.course.count()
  const moduleCount = await prisma.module.count()
  const lessonCount = await prisma.lesson.count()
  const resourceCount = await prisma.resource.count()

  console.log("\nDatabase summary:")
  console.log(`  Courses: ${courseCount}`)
  console.log(`  Modules: ${moduleCount}`)
  console.log(`  Lessons: ${lessonCount}`)
  console.log(`  Resources: ${resourceCount}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
