import db from '../config/database';
import { questions } from '../db/schema/tests';
import { eq } from 'drizzle-orm';
import { questionTypeEnum } from '../db/schema/enums';

type QuestionType = typeof questionTypeEnum.enumValues[number];

export const questionsRepository = {
  createQuestion: async (params: {
    testId: string;
    question: string;
    type: QuestionType;
    options?: string[] | null;
    correctAnswer?: string | null;
    marks?: number;
    position?: number;
    images?: string[];
    explanation?: string | null;
    explanationImages?: string[];
  }) => {
    const { testId, question: questionText, type, options, correctAnswer, marks, position, images, explanation, explanationImages } = params;

    const [newQuestion] = await db
      .insert(questions)
      .values({
        testId,
        question: questionText,
        type,
        options: options ?? null,
        correctAnswer: correctAnswer ?? null,
        marks: marks ?? 1,
        position: position ?? 0,
        images: images ?? [],
        explanation: explanation ?? null,
        explanationImages: explanationImages ?? [],
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return newQuestion;
  },

  getQuestionById: async (id: string) => {
    const [question] = await db
      .select()
      .from(questions)
      .where(eq(questions.id, id))
      .limit(1);

    return question ?? null;
  },

  listByTest: async (testId: string) => {
    return await db
      .select()
      .from(questions)
      .where(eq(questions.testId, testId))
  },

  updateQuestion: async (
    id: string,
    data: Partial<{
      question: string;
      type: QuestionType;
      options: string[] | null;
      correctAnswer: string | null;
      marks: number;
      position: number;
      images: string[];
      explanation: string | null;
      explanationImages: string[];
    }>
  ) => {
    const [updated] = await db
      .update(questions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(questions.id, id))
      .returning();

    return updated ?? null;
  },

  deleteQuestion: async (id: string) => {
    const [deleted] = await db
      .delete(questions)
      .where(eq(questions.id, id))
      .returning();

    return deleted ?? null;
  },
};
