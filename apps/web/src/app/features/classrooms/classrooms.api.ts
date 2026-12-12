import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import type { Chapter, Classroom, EnrolledStudent } from './classroom.models';
import type { DocumentItem, Question } from './question.models';

interface ApiData<T> { data: T; }
export interface Statistics {
  submitted: number;
  enrolled: number;
  average: number | null;
  min: number | null;
  max: number | null;
  topWrongQuestions: { content: string; wrongRate: number }[];
}
interface ClassroomListResponse {
  data: Classroom[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

@Injectable({ providedIn: 'root' })
export class ClassroomsApi {
  private readonly baseUrl = `${environment.apiBaseUrl}/classrooms`;

  constructor(private readonly http: HttpClient) {}

  list(page = 1, limit = 20) {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<ClassroomListResponse>(this.baseUrl, { params });
  }

  create(name: string) {
    return this.http.post<ApiData<Classroom>>(this.baseUrl, { name });
  }

  join(joinCode: string) {
    return this.http.post<ApiData<unknown>>(`${this.baseUrl}/join`, { joinCode });
  }

  get(id: string) {
    return this.http.get<ApiData<Classroom>>(`${this.baseUrl}/${id}`);
  }

  students(id: string) {
    return this.http.get<ApiData<EnrolledStudent[]>>(`${this.baseUrl}/${id}/students`);
  }

  chapters(id: string) {
    return this.http.get<ApiData<Chapter[]>>(`${this.baseUrl}/${id}/chapters`);
  }

  addChapter(id: string, name: string, orderIndex?: number) {
    return this.http.post<ApiData<Chapter>>(`${this.baseUrl}/${id}/chapters`, {
      name,
      ...(orderIndex === undefined ? {} : { orderIndex }),
    });
  }

  questions(classroomId: string, params: Record<string, string | number> = {}) {
    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries({ classroomId, ...params })) httpParams = httpParams.set(key, value);
    return this.http.get<{ data: Question[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>(`${environment.apiBaseUrl}/questions`, { params: httpParams });
  }

  createQuestion(input: unknown) { return this.http.post<ApiData<Question>>(`${environment.apiBaseUrl}/questions`, input); }
  question(id: string) { return this.http.get<ApiData<Question>>(`${environment.apiBaseUrl}/questions/${id}`); }
  assignments(classroomId: string) {
    return this.http.get<ApiData<{ id: string; title: string }[]>>(`${environment.apiBaseUrl}/assignments`, { params: { classroomId } });
  }
  statistics(id: string) {
    return this.http.get<ApiData<Statistics>>(`${environment.apiBaseUrl}/assignments/${id}/statistics`);
  }
  updateQuestion(id: string, input: unknown) { return this.http.patch<ApiData<Question>>(`${environment.apiBaseUrl}/questions/${id}`, input); }
  deleteQuestion(id: string) { return this.http.delete<ApiData<{ ok: true }>>(`${environment.apiBaseUrl}/questions/${id}`); }
  approveQuestion(id: string) { return this.http.post<ApiData<Question>>(`${environment.apiBaseUrl}/questions/${id}/approve`, {}); }
  documents(id: string) { return this.http.get<ApiData<DocumentItem[]>>(`${this.baseUrl}/${id}/documents`); }
  uploadDocument(id: string, file: File) { const body = new FormData(); body.append('file', file); return this.http.post<ApiData<DocumentItem>>(`${this.baseUrl}/${id}/documents`, body); }
}
