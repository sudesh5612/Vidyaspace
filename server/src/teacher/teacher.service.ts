// src/modules/teacher/teacher.service.ts
import { teacherRepository } from './teacher.repository';

export const teacherService = {
  create: async (data: { name: string; email: string; organizationId: string; userId: string }) => {
    return await teacherRepository.createTeacher(data);
  },

  get: async (id: string) => {
    return await teacherRepository.getTeacherById(id);
  },

  list: async (organizationId: string) => {
    return await teacherRepository.listByOrganization(organizationId);
  },

  update: async (id: string, data: Partial<{ name: string; email: string }>) => {
    return await teacherRepository.updateTeacher(id, data);
  },

  delete: async (id: string) => {
    return await teacherRepository.deleteTeacher(id);
  },
};
