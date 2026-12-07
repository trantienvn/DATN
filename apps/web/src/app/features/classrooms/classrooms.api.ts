import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import type { Chapter, Classroom, EnrolledStudent } from './classroom.models';

interface ApiData<T> { data: T; }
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
}
