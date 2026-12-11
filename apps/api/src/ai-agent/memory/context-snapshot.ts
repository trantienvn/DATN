import type { ContextSnapshot } from '../schemas/snapshot.schema.js';

export function renderContextSnapshot(snapshot: ContextSnapshot): string {
  return [
    'ẢNH CHỤP NGỮ CẢNH (chỉ metadata; không có dữ liệu sinh viên):',
    '<context_snapshot>',
    JSON.stringify(snapshot),
    '</context_snapshot>',
    'Dùng id từ ảnh chụp này cho classroomId, chapterId và documentId; không suy đoán id.',
  ].join('\n');
}
