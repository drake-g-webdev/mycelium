"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  BookOpen,
  Sparkles,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Trophy,
  RefreshCcw,
  Loader2,
  Plus,
  Trash2,
  PenLine,
} from "lucide-react"

interface Question {
  id: string
  question: string
  options: string[]
  correctAnswer?: number
  explanation?: string
}

interface QuizResult {
  questionId: string
  question: string
  options: string[]
  userAnswer: number
  correctAnswer: number
  isCorrect: boolean
  explanation: string
}

interface Quiz {
  id: string
  title: string
  description: string | null
  questions: Question[]
  questionCount: number
  passingScore: number
  isAIGenerated: boolean
}

interface QuizSectionProps {
  lessonId: string
  isLoggedIn: boolean
  isCreator?: boolean
}

interface BuilderQuestion {
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

export function QuizSection({ lessonId, isLoggedIn, isCreator }: QuizSectionProps) {
  const router = useRouter()
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isTaking, setIsTaking] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [results, setResults] = useState<{
    score: number
    passed: boolean
    results: QuizResult[]
  } | null>(null)
  const [error, setError] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [builderTitle, setBuilderTitle] = useState("")
  const [builderPassingScore, setBuilderPassingScore] = useState("70")
  const [builderQuestions, setBuilderQuestions] = useState<BuilderQuestion[]>([
    { question: "", options: ["", "", "", ""], correctAnswer: 0, explanation: "" },
  ])
  const [isSavingManual, setIsSavingManual] = useState(false)

  // Load existing quiz
  useEffect(() => {
    async function loadQuiz() {
      try {
        const response = await fetch(`/api/quizzes?lessonId=${lessonId}`)
        if (response.ok) {
          const quizzes = await response.json()
          if (quizzes.length > 0) {
            // Load full quiz details
            const quizResponse = await fetch(`/api/quizzes/${quizzes[0].id}`)
            if (quizResponse.ok) {
              setQuiz(await quizResponse.json())
            }
          }
        }
      } catch (err) {
        console.error("Failed to load quiz:", err)
      } finally {
        setIsLoading(false)
      }
    }
    loadQuiz()
  }, [lessonId])

  const handleGenerateQuiz = async () => {
    if (!isLoggedIn) {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`)
      return
    }

    setIsGenerating(true)
    setError("")

    try {
      const response = await fetch("/api/quizzes/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, numQuestions: 5 }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || "Failed to generate quiz")
      }

      const data = await response.json()
      // Reload quiz
      const quizResponse = await fetch(`/api/quizzes/${data.id}`)
      if (quizResponse.ok) {
        setQuiz(await quizResponse.json())
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate quiz")
    } finally {
      setIsGenerating(false)
    }
  }

  const handleStartQuiz = () => {
    setIsTaking(true)
    setCurrentQuestion(0)
    setAnswers([])
    setResults(null)
  }

  const handleAnswer = (answerIndex: number) => {
    const newAnswers = [...answers]
    newAnswers[currentQuestion] = answerIndex
    setAnswers(newAnswers)
  }

  const handleNext = () => {
    if (currentQuestion < (quiz?.questions.length || 0) - 1) {
      setCurrentQuestion((c) => c + 1)
    }
  }

  const handlePrev = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion((c) => c - 1)
    }
  }

  const handleSubmit = async () => {
    if (!quiz) return

    try {
      const response = await fetch(`/api/quizzes/${quiz.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      })

      if (!response.ok) {
        throw new Error("Failed to submit quiz")
      }

      const data = await response.json()
      setResults(data)
      router.refresh()
    } catch (err) {
      setError("Failed to submit quiz")
    }
  }

  const handleRetry = () => {
    setIsTaking(true)
    setCurrentQuestion(0)
    setAnswers([])
    setResults(null)
  }

  const handleAddQuestion = () => {
    setBuilderQuestions((prev) => [
      ...prev,
      { question: "", options: ["", "", "", ""], correctAnswer: 0, explanation: "" },
    ])
  }

  const handleRemoveQuestion = (index: number) => {
    if (builderQuestions.length <= 1) return
    setBuilderQuestions((prev) => prev.filter((_, i) => i !== index))
  }

  const handleQuestionChange = (index: number, field: keyof BuilderQuestion, value: string | number | string[]) => {
    setBuilderQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, [field]: value } : q))
    )
  }

  const handleOptionChange = (qIndex: number, oIndex: number, value: string) => {
    setBuilderQuestions((prev) =>
      prev.map((q, i) =>
        i === qIndex
          ? { ...q, options: q.options.map((o, j) => (j === oIndex ? value : o)) }
          : q
      )
    )
  }

  const handleSaveManualQuiz = async () => {
    setError("")

    if (!builderTitle.trim()) {
      setError("Quiz title is required")
      return
    }

    // Validate all questions have text and options
    for (let i = 0; i < builderQuestions.length; i++) {
      const q = builderQuestions[i]
      if (!q.question.trim()) {
        setError(`Question ${i + 1} needs question text`)
        return
      }
      const filledOptions = q.options.filter((o) => o.trim())
      if (filledOptions.length < 2) {
        setError(`Question ${i + 1} needs at least 2 options`)
        return
      }
    }

    setIsSavingManual(true)
    try {
      // Filter out empty options
      const cleanedQuestions = builderQuestions.map((q) => ({
        ...q,
        options: q.options.filter((o) => o.trim()),
        correctAnswer: Math.min(q.correctAnswer, q.options.filter((o) => o.trim()).length - 1),
      }))

      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId,
          title: builderTitle.trim(),
          passingScore: parseInt(builderPassingScore) || 70,
          questions: cleanedQuestions,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Failed to create quiz")
      }

      const data = await res.json()
      // Load the new quiz
      const quizResponse = await fetch(`/api/quizzes/${data.id}`)
      if (quizResponse.ok) {
        setQuiz(await quizResponse.json())
      }
      setIsCreating(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create quiz")
    } finally {
      setIsSavingManual(false)
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    )
  }

  // Quiz builder form
  if (isCreating) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <PenLine className="h-5 w-5" />
            Create Quiz
          </CardTitle>
          <CardDescription>Add your own questions for this lesson</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 rounded-md">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label>Quiz Title</Label>
            <Input
              value={builderTitle}
              onChange={(e) => setBuilderTitle(e.target.value)}
              placeholder="e.g. Module 1 Review"
            />
          </div>

          <div className="space-y-2">
            <Label>Passing Score (%)</Label>
            <Input
              type="number"
              min="1"
              max="100"
              value={builderPassingScore}
              onChange={(e) => setBuilderPassingScore(e.target.value)}
            />
          </div>

          <Separator />

          {builderQuestions.map((q, qIdx) => (
            <div key={qIdx} className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Question {qIdx + 1}</Label>
                {builderQuestions.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRemoveQuestion(qIdx)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              <Textarea
                value={q.question}
                onChange={(e) => handleQuestionChange(qIdx, "question", e.target.value)}
                placeholder="Enter question text..."
                rows={2}
              />

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Options (click radio to mark correct answer)</Label>
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${qIdx}`}
                      checked={q.correctAnswer === oIdx}
                      onChange={() => handleQuestionChange(qIdx, "correctAnswer", oIdx)}
                      className="shrink-0"
                    />
                    <Input
                      value={opt}
                      onChange={(e) => handleOptionChange(qIdx, oIdx, e.target.value)}
                      placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                      className="flex-1"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Explanation (optional)</Label>
                <Input
                  value={q.explanation}
                  onChange={(e) => handleQuestionChange(qIdx, "explanation", e.target.value)}
                  placeholder="Why is this the correct answer?"
                />
              </div>
            </div>
          ))}

          <Button variant="outline" className="w-full gap-2" onClick={handleAddQuestion}>
            <Plus className="h-4 w-4" />
            Add Question
          </Button>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => { setIsCreating(false); setError("") }}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={handleSaveManualQuiz}
              disabled={isSavingManual}
            >
              {isSavingManual ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Quiz"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Show results
  if (results) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            {results.passed ? (
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            ) : (
              <XCircle className="h-6 w-6 text-red-500" />
            )}
            <CardTitle>{results.passed ? "Quiz Passed!" : "Quiz Not Passed"}</CardTitle>
          </div>
          <CardDescription>
            You scored {Math.round(results.score)}% ({quiz?.passingScore}% required to pass)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Progress value={results.score} className="h-3" />

          <div className="space-y-4">
            {results.results.map((result, index) => (
              <div
                key={result.questionId}
                className={`p-4 rounded-lg border ${
                  result.isCorrect ? "bg-green-50 dark:bg-green-900/20 border-green-200" : "bg-red-50 dark:bg-red-900/20 border-red-200"
                }`}
              >
                <div className="flex items-start gap-2 mb-2">
                  {result.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                  )}
                  <p className="font-medium">
                    {index + 1}. {result.question}
                  </p>
                </div>
                <div className="ml-7 space-y-1 text-sm">
                  <p>
                    <span className="text-muted-foreground">Your answer:</span>{" "}
                    {result.options[result.userAnswer]}
                  </p>
                  {!result.isCorrect && (
                    <p>
                      <span className="text-muted-foreground">Correct answer:</span>{" "}
                      {result.options[result.correctAnswer]}
                    </p>
                  )}
                  <p className="text-muted-foreground mt-2">{result.explanation}</p>
                </div>
              </div>
            ))}
          </div>

          <Button onClick={handleRetry} className="w-full gap-2">
            <RefreshCcw className="h-4 w-4" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  // Taking quiz
  if (isTaking && quiz) {
    const question = quiz.questions[currentQuestion]
    const progress = ((currentQuestion + 1) / quiz.questions.length) * 100

    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Question {currentQuestion + 1} of {quiz.questions.length}</CardTitle>
            <Badge variant="outline">
              {Math.round(progress)}% complete
            </Badge>
          </div>
          <Progress value={progress} className="h-2" />
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-lg font-medium">{question.question}</p>

          <div className="space-y-2">
            {question.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswer(index)}
                className={`w-full text-left p-4 rounded-lg border transition-colors ${
                  answers[currentQuestion] === index
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/50"
                }`}
              >
                <span className="font-medium mr-2">
                  {String.fromCharCode(65 + index)}.
                </span>
                {option}
              </button>
            ))}
          </div>

          <div className="flex justify-between pt-4">
            <Button
              variant="outline"
              onClick={handlePrev}
              disabled={currentQuestion === 0}
            >
              Previous
            </Button>
            {currentQuestion === quiz.questions.length - 1 ? (
              <Button
                onClick={handleSubmit}
                disabled={answers.length !== quiz.questions.length}
              >
                Submit Quiz
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                disabled={answers[currentQuestion] === undefined}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  // No quiz yet
  if (!quiz) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Quiz
          </CardTitle>
          <CardDescription>
            {isCreator
              ? "Create a quiz for this lesson"
              : "Test your understanding of this lesson"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {error && (
            <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 rounded-md">
              {error}
            </div>
          )}
          {isCreator && (
            <Button
              onClick={() => setIsCreating(true)}
              variant="default"
              className="w-full gap-2"
            >
              <PenLine className="h-4 w-4" />
              Create Quiz
            </Button>
          )}
          <Button
            onClick={handleGenerateQuiz}
            disabled={isGenerating}
            variant={isCreator ? "outline" : "default"}
            className="w-full gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Quiz...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Quiz with AI
              </>
            )}
          </Button>
          {!isLoggedIn && (
            <p className="text-xs text-muted-foreground text-center mt-2">
              Sign in to generate and take quizzes
            </p>
          )}
        </CardContent>
      </Card>
    )
  }

  // Quiz available
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              {quiz.title}
            </CardTitle>
            {quiz.description && (
              <CardDescription>{quiz.description}</CardDescription>
            )}
          </div>
          {quiz.isAIGenerated && (
            <Badge variant="secondary" className="gap-1">
              <Sparkles className="h-3 w-3" />
              AI Generated
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{quiz.questionCount} questions</span>
          <span>{quiz.passingScore}% to pass</span>
        </div>
        <Button onClick={handleStartQuiz} className="w-full">
          <Trophy className="h-4 w-4 mr-2" />
          Start Quiz
        </Button>
      </CardContent>
    </Card>
  )
}
