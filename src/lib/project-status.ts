import type { ProjectStatus } from '../types/project';

export const statusText: Record<ProjectStatus, string> = {
  active: 'Activo',
  maintained: 'Mantenido',
  prototype: 'Prototipo',
  archived: 'Archivado',
};
