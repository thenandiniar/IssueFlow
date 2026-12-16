import axios from "axios";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("issueflow_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Project {
  id: string;
  name: string;
  key: string;
  description: string;
  owner: string;
  members: string[];
  createdAt: string;
  updatedAt: string;
}

export type IssueStatus = "Open" | "In Progress" | "Review" | "Done";
export type Priority = "Low" | "Medium" | "High" | "Critical";

export interface Issue {
  id: string;
  projectId?: string;
  project: string;
  title: string;
  description: string;
  priority: Priority;
  status: IssueStatus;
  assignee: string | null;
  reporter: string;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  issue: string;
  author: string;
  content: string;
  createdAt: string;
}

export interface Activity {
  id: string;
  project: string;
  issue: string | null;
  actor: string;
  action: string;
  details: string;
  createdAt: string;
}

interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<AuthResponse>("/auth/login", {
    email,
    password,
  });

  localStorage.setItem("issueflow_token", data.token);
  return data;
}

export async function register(name: string, email: string, password: string) {
  const { data } = await api.post<AuthResponse>("/auth/register", {
    name,
    email,
    password,
  });

  localStorage.setItem("issueflow_token", data.token);
  return data;
}

export async function getCurrentUser() {
  const { data } = await api.get<{ success: boolean; user: User }>("/auth/me");
  return data.user;
}

export function logout() {
  localStorage.removeItem("issueflow_token");
}

export async function getProjects() {
  const { data } = await api.get<{ success: boolean; projects: Project[] }>("/projects");
  return data.projects;
}

export async function createProject(payload: {
  name: string;
  key: string;
  description: string;
}) {
  const { data } = await api.post<{ success: boolean; project: Project }>(
    "/projects",
    payload,
  );
  return data.project;
}

export async function getIssues(projectId: string) {
  const { data } = await api.get<{ success: boolean; issues: Issue[] }>("/issues", {
    params: { projectId },
  });
  return data.issues;
}

export async function createIssue(payload: {
  projectId: string;
  title: string;
  description: string;
  priority: Priority;
  assignee: string | null;
  dueDate: string | null;
}) {
  const { data } = await api.post<{ success: boolean; issue: Issue }>(
    "/issues",
    payload,
  );
  return data.issue;
}

export async function updateIssue(
  issueId: string,
  payload: Partial<Pick<Issue, "title" | "description" | "status" | "priority" | "assignee" | "dueDate">>,
) {
  const { data } = await api.patch<{ success: boolean; issue: Issue }>(
    `/issues/${issueId}`,
    payload,
  );
  return data.issue;
}

export async function getComments(issueId: string) {
  const { data } = await api.get<{ success: boolean; comments: Comment[] }>(
    `/issues/${issueId}/comments`,
  );
  return data.comments;
}

export async function addComment(issueId: string, content: string) {
  const { data } = await api.post<{ success: boolean; comment: Comment }>(
    `/issues/${issueId}/comments`,
    { content },
  );
  return data.comment;
}

export async function getActivities(projectId: string) {
  const { data } = await api.get<{ success: boolean; activities: Activity[] }>(
    `/projects/${projectId}/activities`,
  );
  return data.activities;
}
