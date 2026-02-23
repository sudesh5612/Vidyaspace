export const isQuestionTypeAutoGradable = (type: string): boolean => {
  return type === 'MULTIPLE_CHOICE' || type === 'TRUE_FALSE';
}