export interface StoredProject {
  techStack: string;
  [key: string]: unknown;
}

export function serializeTechStack(techStack: string[]): string {
  return JSON.stringify(techStack);
}

export function withParsedTechStack<T extends StoredProject>(
  project: T,
): Omit<T, 'techStack'> & { techStack: string[] } {
  return { ...project, techStack: JSON.parse(project.techStack) };
}
