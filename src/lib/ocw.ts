// MIT OCW Course data types and utilities

export interface OCWCourseData {
  ocwId: string
  title: string
  description: string
  department: string
  courseNumber: string
  sourceUrl: string
  difficulty: "Introductory" | "Undergraduate" | "Graduate"
  imageUrl?: string
  modules: OCWModuleData[]
}

export interface OCWModuleData {
  title: string
  description?: string
  orderIndex: number
  lessons: OCWLessonData[]
}

export interface OCWLessonData {
  title: string
  description?: string
  orderIndex: number
  resources: OCWResourceData[]
}

export interface OCWResourceData {
  type: "VIDEO" | "PDF" | "READING" | "ASSIGNMENT" | "EXAM" | "TRANSCRIPT"
  title: string
  url: string
  duration?: number // in seconds for videos
  orderIndex: number
}

// Popular MIT OCW courses to seed
export const SEED_COURSES: OCWCourseData[] = [
  {
    ocwId: "6-0001-fall-2016",
    title: "Introduction to Computer Science and Programming in Python",
    description:
      "This course is the first of a two-course sequence: Introduction to Computer Science and Programming Using Python, and Introduction to Computational Thinking and Data Science. Together, they are designed to help people with no prior exposure to computer science or programming learn to think computationally and write programs to tackle useful problems.",
    department: "Electrical Engineering and Computer Science",
    courseNumber: "6.0001",
    sourceUrl:
      "https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/",
    difficulty: "Introductory",
    imageUrl:
      "https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/6-0001f16.jpg",
    modules: [
      {
        title: "Introduction and Python Basics",
        orderIndex: 0,
        lessons: [
          {
            title: "What is Computation?",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 1: What is Computation?",
                url: "https://www.youtube.com/watch?v=ytpJdnlu9ug",
                duration: 2940,
                orderIndex: 0,
              },
              {
                type: "PDF",
                title: "Lecture 1 Slides",
                url: "https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/resources/mit6_0001f16_lec1/",
                orderIndex: 1,
              },
            ],
          },
          {
            title: "Branching and Iteration",
            orderIndex: 1,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 2: Branching and Iteration",
                url: "https://www.youtube.com/watch?v=0jljZRnHwOI",
                duration: 2820,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "String Manipulation, Guess and Check, Approximations, Bisection",
            orderIndex: 2,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 3: String Manipulation",
                url: "https://www.youtube.com/watch?v=SE4P7IVCunE",
                duration: 2700,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
      {
        title: "Functions and Abstraction",
        orderIndex: 1,
        lessons: [
          {
            title: "Decomposition, Abstraction, and Functions",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 4: Decomposition, Abstraction, and Functions",
                url: "https://www.youtube.com/watch?v=MjbuarJ7SE0",
                duration: 2880,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "Tuples, Lists, Aliasing, Mutability, and Cloning",
            orderIndex: 1,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 5: Tuples and Lists",
                url: "https://www.youtube.com/watch?v=RvRKT-jXvko",
                duration: 2760,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
      {
        title: "Recursion and Data Structures",
        orderIndex: 2,
        lessons: [
          {
            title: "Recursion and Dictionaries",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 6: Recursion and Dictionaries",
                url: "https://www.youtube.com/watch?v=WPSeyjX1-4s",
                duration: 2640,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    ocwId: "18-06sc-fall-2011",
    title: "Linear Algebra",
    description:
      "This course covers matrix theory and linear algebra, emphasizing topics useful in other disciplines such as physics, economics and social sciences, natural sciences, and engineering. It parallels the combination of theory and applications in Professor Strang's textbook Introduction to Linear Algebra.",
    department: "Mathematics",
    courseNumber: "18.06SC",
    sourceUrl: "https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/",
    difficulty: "Undergraduate",
    imageUrl:
      "https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/18-06scf11.jpg",
    modules: [
      {
        title: "Ax = b and the Four Subspaces",
        description: "The geometry of linear equations",
        orderIndex: 0,
        lessons: [
          {
            title: "The Geometry of Linear Equations",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 1: The Geometry of Linear Equations",
                url: "https://www.youtube.com/watch?v=J7DzL2_Na80",
                duration: 2380,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "Elimination with Matrices",
            orderIndex: 1,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 2: Elimination with Matrices",
                url: "https://www.youtube.com/watch?v=QVKj3LADCnA",
                duration: 2760,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "Multiplication and Inverse Matrices",
            orderIndex: 2,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 3: Multiplication and Inverse Matrices",
                url: "https://www.youtube.com/watch?v=FX4C-JpTFgY",
                duration: 2940,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
      {
        title: "Factorization into A = LU",
        orderIndex: 1,
        lessons: [
          {
            title: "Factorization into A = LU",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 4: Factorization into A = LU",
                url: "https://www.youtube.com/watch?v=MsIvs_6vC38",
                duration: 2640,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    ocwId: "6-006-fall-2011",
    title: "Introduction to Algorithms",
    description:
      "This course provides an introduction to mathematical modeling of computational problems. It covers the common algorithms, algorithmic paradigms, and data structures used to solve these problems. The course emphasizes the relationship between algorithms and programming, and introduces basic performance measures and analysis techniques for these problems.",
    department: "Electrical Engineering and Computer Science",
    courseNumber: "6.006",
    sourceUrl: "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/",
    difficulty: "Undergraduate",
    modules: [
      {
        title: "Unit 1: Introduction",
        orderIndex: 0,
        lessons: [
          {
            title: "Algorithmic Thinking, Peak Finding",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 1: Algorithmic Thinking, Peak Finding",
                url: "https://www.youtube.com/watch?v=HtSuA80QTyo",
                duration: 3180,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "Models of Computation, Document Distance",
            orderIndex: 1,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 2: Models of Computation",
                url: "https://www.youtube.com/watch?v=Zc54gFhdpLA",
                duration: 2940,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
      {
        title: "Unit 2: Sorting and Trees",
        orderIndex: 1,
        lessons: [
          {
            title: "Insertion Sort, Merge Sort",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 3: Insertion Sort, Merge Sort",
                url: "https://www.youtube.com/watch?v=Kg4bqzAqRBM",
                duration: 3060,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "Heaps and Heap Sort",
            orderIndex: 1,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 4: Heaps and Heap Sort",
                url: "https://www.youtube.com/watch?v=B7hVxCmfPtM",
                duration: 3120,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    ocwId: "8-01sc-fall-2016",
    title: "Physics I: Classical Mechanics",
    description:
      "This first course in the physics curriculum introduces classical mechanics. Historically, a set of core concepts—space, time, mass, force, momentum, torque, and angular momentum—were introduced in classical mechanics in order to solve the most famous physics problem, the motion of the planets.",
    department: "Physics",
    courseNumber: "8.01SC",
    sourceUrl: "https://ocw.mit.edu/courses/8-01sc-classical-mechanics-fall-2016/",
    difficulty: "Introductory",
    modules: [
      {
        title: "Week 1: Kinematics",
        orderIndex: 0,
        lessons: [
          {
            title: "1D Kinematics - Position and Velocity",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "1.1 Coordinate Systems and Unit Vectors",
                url: "https://www.youtube.com/watch?v=NDhP8L1Fhkg",
                duration: 540,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "1D Kinematics - Acceleration",
            orderIndex: 1,
            resources: [
              {
                type: "VIDEO",
                title: "2.1 Introduction to Acceleration",
                url: "https://www.youtube.com/watch?v=veGUNj4CF8E",
                duration: 480,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    ocwId: "14-01sc-fall-2011",
    title: "Principles of Microeconomics",
    description:
      "This course introduces microeconomic concepts and analysis, supply and demand analysis, theories of the firm and individual behavior, competition and monopoly, and welfare economics. Students will learn to apply economic principles to understand and analyze real-world economic issues.",
    department: "Economics",
    courseNumber: "14.01SC",
    sourceUrl: "https://ocw.mit.edu/courses/14-01sc-principles-of-microeconomics-fall-2011/",
    difficulty: "Introductory",
    modules: [
      {
        title: "Unit 1: Supply and Demand",
        orderIndex: 0,
        lessons: [
          {
            title: "Introduction to Microeconomics",
            orderIndex: 0,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 1: Introduction to Microeconomics",
                url: "https://www.youtube.com/watch?v=Vss3nofHpZI",
                duration: 2940,
                orderIndex: 0,
              },
            ],
          },
          {
            title: "Supply and Demand",
            orderIndex: 1,
            resources: [
              {
                type: "VIDEO",
                title: "Lecture 2: Supply and Demand",
                url: "https://www.youtube.com/watch?v=g9aDizJpd_s",
                duration: 2820,
                orderIndex: 0,
              },
            ],
          },
        ],
      },
    ],
  },
]

// Helper to format duration for display
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}m`
}

// Calculate total course duration
export function calculateCourseDuration(modules: OCWModuleData[]): number {
  return modules.reduce((total, module) => {
    return (
      total +
      module.lessons.reduce((lessonTotal, lesson) => {
        return (
          lessonTotal +
          lesson.resources.reduce((resourceTotal, resource) => {
            return resourceTotal + (resource.duration || 0)
          }, 0)
        )
      }, 0)
    )
  }, 0)
}

// Count total lessons in a course
export function countLessons(modules: OCWModuleData[]): number {
  return modules.reduce((total, module) => total + module.lessons.length, 0)
}
