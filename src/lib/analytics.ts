export interface ProjectStatsRow {
  views: number;
  likes: number;
}

export interface ProjectStats {
  totalProjectViews: number;
  totalProjectLikes: number;
}

export function sumProjectStats(projects: ProjectStatsRow[]): ProjectStats {
  return {
    totalProjectViews: projects.reduce((acc, p) => acc + p.views, 0),
    totalProjectLikes: projects.reduce((acc, p) => acc + p.likes, 0),
  };
}
