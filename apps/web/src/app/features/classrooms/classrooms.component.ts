import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import type { UserRole } from '../../core/auth/auth.models';
import { ClassroomsApi } from './classrooms.api';
import type { ApiErrorResponse, Classroom } from './classroom.models';
import type { DocumentItem, Question } from './question.models';

@Component({
  selector: 'app-classrooms',
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `
    <main class="page-shell">
      <header class="masthead">
        <a class="wordmark" [routerLink]="['/', role.toLowerCase()]">Trắc Nghiệm<span>.</span></a>
        <div class="account">
          <span>{{ roleLabel() }}</span>
          <button type="button" (click)="session.logout()">Đăng xuất</button>
        </div>
      </header>

      @if (classroom()) {
        <section class="detail-view">
          <button class="back" type="button" (click)="backToList()">← Danh sách lớp học</button>
          <div class="detail-heading">
            <div><p class="context">{{ roleLabel() }} / Lớp học</p><h1>{{ classroom()?.name }}</h1><p class="teacher">Giảng viên: {{ classroom()?.teacher?.fullName }}</p></div>
            @if (isTeacher() && classroom()?.joinCode) {
              <div class="code-box"><span>Mã tham gia lớp</span><strong>{{ classroom()?.joinCode }}</strong><button type="button" (click)="copyJoinCode()">{{ copied() ? 'Đã sao chép' : 'Sao chép' }}</button></div>
            }
          </div>
          <div class="tabs" role="tablist">
            @if (isTeacher()) {
              <button type="button" role="tab" [attr.aria-selected]="activeTab() === 'students'" [class.selected]="activeTab() === 'students'" (click)="setTab('students')">Sinh viên <span>{{ students().length }}</span></button>
            }
            <button type="button" role="tab" [attr.aria-selected]="activeTab() === 'chapters'" [class.selected]="activeTab() === 'chapters'" (click)="setTab('chapters')">Chương <span>{{ chapters().length }}</span></button>
            @if (isTeacher()) { <button type="button" role="tab" [attr.aria-selected]="activeTab() === 'questions'" [class.selected]="activeTab() === 'questions'" (click)="setTab('questions')">Ngân hàng câu hỏi <span>{{ questions().length }}</span></button><button type="button" role="tab" [attr.aria-selected]="activeTab() === 'documents'" [class.selected]="activeTab() === 'documents'" (click)="setTab('documents')">Tài liệu <span>{{ documents().length }}</span></button> }
          </div>
          @if (activeTab() === 'students' && isTeacher()) {
            <section class="panel"><div class="panel-head"><div><h2>Danh sách sinh viên</h2><p>Thành viên đã tham gia lớp học</p></div><span class="count">{{ students().length }} sinh viên</span></div>
              @if (students().length) {
                <div class="student-table"><div class="table-row table-head"><span>SINH VIÊN</span><span>EMAIL</span><span>NGÀY THAM GIA</span></div>
                  @for (student of students(); track student.id) {
                    <div class="table-row"><div class="student-name"><span class="avatar">{{ initials(student.fullName) }}</span><strong>{{ student.fullName }}</strong></div><span>{{ student.email }}</span><span>{{ student.joinedAt | date:'dd/MM/yyyy' }}</span></div>
                  }
                </div>
              } @else { <div class="empty"><span class="empty-icon">♧</span><strong>Chưa có sinh viên</strong><p>Chia sẻ mã tham gia để sinh viên vào lớp.</p></div> }
            </section>
          }
          @if (activeTab() === 'questions' && isTeacher()) { <section class="panel"><div class="panel-head"><div><h2>Ngân hàng câu hỏi</h2><p>Câu hỏi đã duyệt và câu hỏi nháp của lớp</p></div><div class="question-toolbar"><select class="toolbar-select" [value]="questionStatus()" (change)="questionStatus.set(inputValue($event)); loadQuestions()"><option value="">Tất cả trạng thái</option><option value="DRAFT">Nháp</option><option value="APPROVED">Đã duyệt</option></select><button class="primary small" type="button" (click)="openQuestionDialog()">Thêm câu hỏi</button></div></div>@if (questions().length) { <div class="chapter-list">@for (question of questions(); track question.id) { <div class="chapter-row"><span class="chapter-index">{{ question.type === 'TRUE_FALSE' ? 'TF' : 'Q' }}</span><div><strong>{{ question.content }}</strong><small class="question-meta">{{ question.difficulty }} · {{ question.status }}</small></div><button class="text-action" type="button" (click)="openQuestionDialog(question)">Sửa</button>@if (question.status === 'DRAFT') { <button class="text-action" type="button" (click)="approveQuestion(question)">Duyệt</button> }<button class="text-action danger" type="button" (click)="deleteQuestion(question)">Xóa</button></div> } </div> } @else { <div class="empty"><strong>Chưa có câu hỏi</strong><p>Hãy tạo câu hỏi cho lớp học này.</p></div> }</section> }
          @if (activeTab() === 'documents' && isTeacher()) { <section class="panel"><div class="panel-head"><div><h2>Tài liệu</h2><p>Văn bản dùng làm nguồn cho ngân hàng câu hỏi</p></div><label class="text-action">Tải tài liệu<input type="file" hidden accept=".pdf,.docx,.txt" (change)="uploadDocument($event)" /></label></div>@if (documents().length) { <div class="chapter-list">@for (document of documents(); track document.id) { <div class="chapter-row"><span class="chapter-index">📄</span><div><strong>{{ document.fileName }}</strong><small class="question-meta">{{ document.textLength }} ký tự · {{ document.mimeType }}</small></div></div> }</div> } @else { <div class="empty"><strong>Chưa có tài liệu</strong><p>Tải PDF, DOCX hoặc TXT tối đa 10 MB.</p></div> }</section> }
          @if (activeTab() === 'chapters') {
            <section class="panel"><div class="panel-head"><div><h2>Chương học</h2><p>Nội dung được sắp xếp theo thứ tự giảng dạy</p></div>
              @if (isTeacher()) { <button class="primary small" type="button" (click)="chapterDialog.set(true)">Thêm chương</button> }
            </div>
            @if (chapters().length) {
              <div class="chapter-list">@for (chapter of chapters(); track chapter.id) {
                <div class="chapter-row"><span class="chapter-index">{{ chapter.orderIndex }}</span><strong>{{ chapter.name }}</strong><span class="chapter-meta">Chương học</span></div>
              }</div>
            } @else { <div class="empty"><span class="empty-icon">▤</span><strong>Chưa có chương học</strong><p>{{ isTeacher() ? 'Thêm chương đầu tiên cho lớp này.' : 'Giảng viên chưa thêm chương học.' }}</p></div> }
            </section>
          }
        </section>
      } @else {
        <section class="list-view">
          <div class="title-row"><div><p class="context">{{ roleLabel() }} / Không gian học tập</p><h1>{{ isTeacher() ? 'Lớp học của tôi' : 'Lớp học của bạn' }}</h1><p class="intro">{{ isTeacher() ? 'Tổ chức nội dung và theo dõi danh sách sinh viên.' : 'Các lớp học bạn đã tham gia sẽ xuất hiện tại đây.' }}</p></div>
            <button class="primary" type="button" (click)="openMainDialog()">{{ isTeacher() ? '＋  Tạo lớp' : '＋  Tham gia lớp' }}</button>
          </div>
          @if (error()) { <p class="error-message" role="alert">{{ error() }}</p> }
          @if (loading()) { <div class="loading">Đang tải lớp học…</div> }
          @else if (classrooms().length) {
            <div class="class-table"><div class="class-row class-head"><span>TÊN LỚP HỌC</span><span>{{ isTeacher() ? 'MÃ THAM GIA' : 'GIẢNG VIÊN' }}</span><span>THÀNH VIÊN</span><span>NỘI DUNG</span><span></span></div>
              @for (item of classrooms(); track item.id) {
                <button class="class-row class-item" type="button" (click)="openClassroom(item)"><span class="class-title"><span class="class-avatar">{{ initials(item.name) }}</span><span><strong>{{ item.name }}</strong><small>{{ item.createdAt | date:'dd/MM/yyyy' }}</small></span></span>
                  <span class="table-value">{{ isTeacher() ? item.joinCode : item.teacher?.fullName }}</span><span class="table-value">{{ item.studentCount ?? item._count?.enrollments ?? 0 }} sinh viên</span><span class="table-value">{{ item.chapterCount ?? item._count?.chapters ?? 0 }} chương</span><span class="open-arrow">↗</span>
                </button>
              }
            </div>
          } @else { <div class="empty-list"><span class="empty-icon">⌂</span><h2>{{ isTeacher() ? 'Tạo lớp học đầu tiên' : 'Bạn chưa tham gia lớp học' }}</h2><p>{{ isTeacher() ? 'Tạo một lớp để chia sẻ mã tham gia và bắt đầu tổ chức nội dung.' : 'Nhập mã tham gia do giảng viên cung cấp để vào lớp.' }}</p><button class="text-action" type="button" (click)="openMainDialog()">{{ isTeacher() ? 'Tạo lớp mới' : 'Nhập mã tham gia' }} <span>→</span></button></div> }
          
        </section>
      }

      @if (mainDialog()) {
        <div class="overlay" (click)="closeDialog()" (keydown.escape)="closeDialog()">
          <section class="dialog" role="dialog" aria-modal="true" [attr.aria-labelledby]="createdClassroom() ? 'created-title' : 'dialog-title'" (click)="$event.stopPropagation()">
            <button class="close" type="button" aria-label="Đóng" (click)="closeDialog()">×</button>
            @if (createdClassroom()) {
              <div class="success-mark">✓</div><p class="context">ĐÃ TẠO LỚP HỌC</p><h2 id="created-title">{{ createdClassroom()?.name }}</h2><p class="dialog-copy">Chia sẻ mã này với sinh viên để họ tham gia lớp học.</p>
              <div class="large-code">{{ createdClassroom()?.joinCode }}</div>
              <button class="primary full" type="button" (click)="copyCreatedCode()">{{ copied() ? 'Đã sao chép mã' : 'Sao chép mã tham gia' }}</button><button class="quiet full" type="button" (click)="showCreatedClassroom()">Mở lớp học</button>
            } @else if (isTeacher()) {
              <p class="context">LỚP HỌC MỚI</p><h2 id="dialog-title">Tạo lớp học</h2><p class="dialog-copy">Đặt tên cho lớp. Mã tham gia sẽ được tạo tự động.</p>
              <label for="class-name">Tên lớp học</label><input id="class-name" [value]="className()" (input)="className.set(inputValue($event))" maxlength="100" placeholder="Ví dụ: Toán học 10A" autofocus />
              @if (dialogError()) { <p class="error-message" role="alert">{{ dialogError() }}</p> }
              <button class="primary full" type="button" [disabled]="saving() || !className().trim()" (click)="createClassroom()">{{ saving() ? 'Đang tạo…' : 'Tạo lớp' }}</button>
            } @else {
              <p class="context">THAM GIA LỚP HỌC</p><h2 id="dialog-title">Nhập mã lớp</h2><p class="dialog-copy">Nhập mã 8 ký tự do giảng viên cung cấp.</p>
              <label for="join-code">Mã tham gia</label><input id="join-code" [value]="joinCode()" (input)="joinCode.set(inputValue($event).toUpperCase())" maxlength="8" placeholder="VD: 7KQ4M8PX" autocomplete="off" />
              @if (dialogError()) { <p class="error-message" role="alert">{{ dialogError() }}</p> }
              <button class="primary full" type="button" [disabled]="saving() || joinCode().trim().length !== 8" (click)="joinClassroom()">{{ saving() ? 'Đang tham gia…' : 'Tham gia lớp' }}</button>
            }
          </section>
        </div>
      }

      @if (questionDialog()) {
        <div class="overlay" (click)="questionDialog.set(false)" (keydown.escape)="questionDialog.set(false)"><section class="dialog question-dialog" role="dialog" aria-modal="true" aria-labelledby="question-dialog-title" (click)="$event.stopPropagation()"><div class="dialog-head"><div><p class="context">NGÂN HÀNG CÂU HỎI</p><h2 id="question-dialog-title">{{ editingQuestion() ? 'Sửa câu hỏi' : 'Tạo câu hỏi' }}</h2></div><button class="close" type="button" aria-label="Đóng" (click)="questionDialog.set(false)">×</button></div><div class="field"><label for="question-content">Nội dung</label><textarea id="question-content" [value]="questionContent()" (input)="questionContent.set(inputValue($event))" maxlength="2000"></textarea></div><div class="question-settings"><div class="field"><label for="question-type">Loại câu hỏi</label><select id="question-type" [value]="questionType()" (change)="changeQuestionType($event)"><option value="SINGLE_CHOICE">Một đáp án</option><option value="MULTIPLE_CHOICE">Nhiều đáp án</option><option value="TRUE_FALSE">Đúng / Sai</option></select></div><div class="field"><label for="question-difficulty">Độ khó</label><select id="question-difficulty" [value]="questionDifficulty()" (change)="changeQuestionDifficulty($event)"><option value="EASY">Dễ</option><option value="MEDIUM">Trung bình</option><option value="HARD">Khó</option></select></div></div><div class="option-editor">@for (option of questionOptions(); track $index) { <div class="option-row"><input [value]="option.content" (input)="updateOption($index, inputValue($event))" placeholder="Nội dung đáp án"><label class="correct-choice"><input type="{{ questionType() === 'MULTIPLE_CHOICE' ? 'checkbox' : 'radio' }}" name="correct-option" [checked]="option.isCorrect" (change)="toggleOption($index)"><span>Đúng</span></label>@if (questionType() !== 'TRUE_FALSE' && questionOptions().length > 2) { <button class="remove-option" type="button" aria-label="Xóa đáp án" (click)="removeOption($index)">×</button> }</div> }</div><button class="quiet add-option" type="button" (click)="addOption()">+ Thêm đáp án</button>@if (dialogError()) { <p class="error-message" role="alert">{{ dialogError() }}</p> }<button class="primary full save-question" type="button" [disabled]="saving()" (click)="saveQuestion()">{{ saving() ? 'Đang lưu…' : 'Lưu câu hỏi' }}</button></section></div>
      }

      @if (chapterDialog()) {
        <div class="overlay" (click)="chapterDialog.set(false)" (keydown.escape)="chapterDialog.set(false)">
          <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="chapter-dialog-title" (click)="$event.stopPropagation()">
            <button class="close" type="button" aria-label="Đóng" (click)="chapterDialog.set(false)">×</button>
            <p class="context">NỘI DUNG LỚP HỌC</p><h2 id="chapter-dialog-title">Thêm chương</h2><p class="dialog-copy">Tên chương sẽ hiển thị với tất cả thành viên trong lớp.</p>
            <label for="chapter-name">Tên chương</label><input id="chapter-name" [value]="chapterName()" (input)="chapterName.set(inputValue($event))" maxlength="100" placeholder="Ví dụ: Hàm số và đồ thị" autofocus />
            @if (dialogError()) { <p class="error-message" role="alert">{{ dialogError() }}</p> }
            <button class="primary full" type="button" [disabled]="saving() || !chapterName().trim()" (click)="addChapter()">{{ saving() ? 'Đang lưu…' : 'Lưu chương' }}</button>
          </section>
        </div>
      }
    </main>
  `,
  styles: [`
    :host { display:block; min-height:100vh; color:#263754; }
    .page-shell { min-height:100vh; background:#f6f8fc; }
    .masthead { height:64px; display:flex; justify-content:space-between; align-items:center; padding:0 clamp(20px,6vw,88px); border-bottom:1px solid #e8edf4; background:white; }
    .wordmark { color:#20314f; font-size:15px; font-weight:700; letter-spacing:-.04em; text-decoration:none; }.wordmark span { color:#4169d8; }
    .account { display:flex; align-items:center; gap:20px; color:#77849a; font-size:11px; }.account button { border:0; background:none; color:#60708a; font-size:11px; cursor:pointer; }
    .list-view,.detail-view { width:min(100%,1130px); margin:auto; padding:44px clamp(20px,5vw,62px) 28px; }
    .title-row { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-bottom:31px; }.context { margin:0 0 9px; color:#7887a2; font-size:10px; }.title-row h1,.detail-heading h1 { margin:0; color:#20314f; font-size:27px; letter-spacing:-.045em; }.intro,.teacher { margin:9px 0 0; color:#8491a6; font-size:12px; }
    .primary { min-height:41px; padding:0 17px; border:1px solid #3158d5; border-radius:6px; background:#3158d5; color:white; font-size:11px; font-weight:600; cursor:pointer; }.primary:hover:not(:disabled) { background:#2849bb; }.primary:disabled { cursor:not-allowed; opacity:.55; }.primary.small { min-height:35px; }.primary.full { width:100%; margin-top:18px; }
    .class-table { border-top:1px solid #dfe5ee; }.class-row { display:grid; grid-template-columns:minmax(210px,2fr) minmax(125px,1fr) minmax(110px,.8fr) minmax(90px,.7fr) 24px; gap:18px; align-items:center; }.class-head { min-height:42px; color:#8995a8; font-size:9px; letter-spacing:.08em; }.class-item { width:100%; min-height:78px; padding:11px 0; border:0; border-top:1px solid #e5eaf1; background:transparent; color:#6f7d93; text-align:left; cursor:pointer; }.class-item:hover { background:#fff; }.class-title { display:flex; align-items:center; gap:12px; }.class-avatar { display:grid; width:37px; height:37px; place-items:center; border:1px solid #dce5fa; border-radius:9px; background:#edf2ff; color:#4164c5; font-size:12px; font-weight:700; }.class-title>span:last-child { display:grid; gap:5px; }.class-title strong { color:#30415e; font-size:12px; }.class-title small { color:#9aa5b5; font-size:10px; }.table-value { font-size:10px; }.open-arrow { color:#7187c6; text-align:right; }.class-item:focus-visible,.primary:focus-visible,.quiet:focus-visible,.text-action:focus-visible,.tabs button:focus-visible,.back:focus-visible { outline:3px solid #8aa2ec; outline-offset:3px; }
    .empty-list { display:flex; min-height:300px; flex-direction:column; align-items:center; justify-content:center; margin-top:8px; border-top:1px solid #dfe5ee; text-align:center; }.empty-icon { display:grid; width:48px; height:48px; place-items:center; border:1px solid #dce5f6; border-radius:14px; background:#eff3fc; color:#6880c8; font-size:21px; }.empty-list h2 { margin:17px 0 0; color:#354662; font-size:16px; }.empty-list p { max-width:330px; margin:8px 0 14px; color:#8a96a9; font-size:11px; line-height:1.65; }.text-action { border:0; background:none; color:#3158d5; font-size:11px; font-weight:600; cursor:pointer; }.text-action span { margin-left:6px; }.loading { padding:40px 0; color:#8693a7; font-size:12px; }
    footer { margin-top:54px; color:#9aa5b5; font-size:9px; }
    .back { padding:0; border:0; background:transparent; color:#63738d; font-size:11px; cursor:pointer; }.detail-heading { display:flex; align-items:center; justify-content:space-between; gap:22px; margin:23px 0 30px; }.code-box { display:grid; min-width:190px; gap:7px; padding:12px 15px; border-left:2px solid #4169d8; background:#edf2ff; }.code-box>span { color:#687ba8; font-size:9px; }.code-box strong { color:#263f80; font-size:19px; letter-spacing:.15em; }.code-box button { width:max-content; padding:0; border:0; background:none; color:#3158d5; font-size:9px; font-weight:600; cursor:pointer; }
    .tabs { display:flex; gap:25px; border-bottom:1px solid #dfe5ee; }.tabs button { display:flex; align-items:center; gap:7px; padding:0 2px 13px; border:0; border-bottom:2px solid transparent; background:none; color:#78869a; font-size:11px; cursor:pointer; }.tabs button.selected { border-bottom-color:#3158d5; color:#304fbb; font-weight:600; }.tabs button span { color:#95a1b4; font-size:9px; }
    .panel { min-height:320px; margin-top:20px; padding:19px 20px; border:1px solid #e6ebf2; background:#fff; }.panel-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:17px; }.panel-head h2 { margin:0; color:#32435f; font-size:13px; }.panel-head p { margin:5px 0 0; color:#97a2b2; font-size:10px; }.count { color:#8996aa; font-size:10px; }
    .table-row { display:grid; grid-template-columns:minmax(190px,1.2fr) minmax(180px,1.2fr) minmax(130px,.8fr); gap:16px; align-items:center; min-height:57px; border-top:1px solid #edf0f4; color:#738096; font-size:10px; }.table-head { min-height:34px; color:#96a1b1; font-size:8px; letter-spacing:.08em; }.student-name { display:flex; align-items:center; gap:10px; color:#3b4d69; }.student-name strong { font-size:10px; }.avatar { display:grid; width:29px; height:29px; place-items:center; border-radius:50%; background:#edf2ff; color:#4665bd; font-size:9px; font-weight:600; }
    .chapter-list { border-top:1px solid #edf0f4; }.chapter-row { display:grid; grid-template-columns:32px 1fr 100px; align-items:center; gap:12px; min-height:55px; border-bottom:1px solid #edf0f4; }.chapter-index { display:grid; width:27px; height:27px; place-items:center; border-radius:6px; background:#f0f3fa; color:#6679aa; font-size:10px; }.chapter-row strong { color:#40516d; font-size:11px; }.chapter-meta { color:#9ba6b6; font-size:9px; text-align:right; }
    .empty { display:flex; min-height:215px; flex-direction:column; align-items:center; justify-content:center; text-align:center; }.empty .empty-icon { width:39px; height:39px; border-radius:11px; font-size:18px; }.empty strong { margin-top:12px; color:#4a5a73; font-size:11px; }.empty p { max-width:300px; margin:6px 0 0; color:#929eaf; font-size:10px; }
    .overlay { position:fixed; inset:0; z-index:10; display:grid; place-items:center; padding:20px; background:#1b2b49a8; }.dialog { position:relative; width:min(100%,420px); padding:31px; border:1px solid #e0e6ef; background:white; box-shadow:0 25px 70px #12213d33; }.dialog h2 { margin:0; color:#263754; font-size:20px; letter-spacing:-.03em; }.dialog-copy { margin:8px 0 23px; color:#808da1; font-size:11px; line-height:1.6; }.dialog label { display:block; margin-bottom:7px; color:#4b5b74; font-size:10px; font-weight:600; }.dialog input { width:100%; height:43px; padding:0 12px; border:1px solid #dce3ed; border-radius:4px; outline:0; color:#344563; font-size:12px; }.dialog input:focus { border-color:#5d79d7; box-shadow:0 0 0 3px #5d79d71a; }.dialog input::placeholder { color:#a8b1bf; }.close { position:absolute; top:12px; right:15px; width:28px; height:28px; border:0; background:none; color:#8793a4; font-size:22px; cursor:pointer; }.success-mark { display:grid; width:37px; height:37px; place-items:center; margin-bottom:18px; border-radius:50%; background:#e5f6ee; color:#218d63; font-size:16px; }.large-code { padding:19px; border:1px dashed #9dafe4; background:#f3f6ff; color:#2c478f; font-size:29px; font-weight:700; letter-spacing:.22em; text-align:center; }.quiet { min-height:37px; border:0; background:transparent; color:#5871bd; font-size:10px; cursor:pointer; }.error-message { color:#b83842; font-size:10px; line-height:1.5; }
    .question-toolbar,.option-row,.correct-choice,.dialog-head { display:flex; align-items:center; gap:12px; }.toolbar-select,.question-toolbar .small { height:40px; }.toolbar-select { width:180px; padding:0 32px 0 14px; border:1px solid #d1d5db; border-radius:8px; background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath fill='none' stroke='%236b7280' stroke-width='1.5' d='M1 1.5 6 6.5 11 1.5'/%3E%3C/svg%3E") right 12px center/12px no-repeat; color:#374151; font-size:14px; appearance:none; }.question-toolbar .small { white-space:nowrap; }
    .question-dialog { width:min(100%,680px); padding:24px; border-radius:12px; }.dialog-head { align-items:flex-start; justify-content:space-between; margin-bottom:16px; }.question-dialog .close { position:static; width:32px; height:32px; }.field { margin-top:16px; }.question-dialog :is(textarea,select),.option-row input { border:1px solid #d1d5db; border-radius:8px; outline:0; color:#374151; font-size:14px; }.question-dialog :is(textarea,select) { width:100%; background:#fff; }.question-dialog textarea { min-height:96px; padding:10px 12px; }.question-dialog select { height:40px; padding:0 12px; }.question-dialog :is(textarea,select):focus,.option-row input:focus { border-color:#2563eb; box-shadow:0 0 0 3px #2563eb26; }.question-settings { display:grid; grid-template-columns:1fr 1fr; gap:16px; }.option-editor { margin:24px 0; }.option-row { margin-bottom:12px; }.option-row input { flex:1; }.correct-choice { gap:6px; margin:0; white-space:nowrap; cursor:pointer; }.correct-choice input { width:18px; height:18px; margin:0; accent-color:#2563eb; }.remove-option { width:32px; height:32px; border:0; background:none; color:#dc2626; font-size:22px; cursor:pointer; }.add-option { margin:0 0 24px; padding:0; color:#2563eb; font-size:14px; font-weight:600; }.save-question { height:44px; margin:0; border-radius:8px; font-size:14px; }
    @media(max-width:560px) { .question-toolbar,.question-settings { display:grid; grid-template-columns:1fr; }.toolbar-select { width:100%; }.option-row { align-items:stretch; flex-wrap:wrap; }.correct-choice { min-height:40px; } }
    @media(max-width:760px) { .class-row { grid-template-columns:minmax(180px,1.6fr) minmax(110px,1fr) 22px; }.class-head span:nth-child(3),.class-head span:nth-child(4),.class-item .table-value:nth-of-type(2),.class-item .table-value:nth-of-type(3) { display:none; }.title-row { align-items:flex-start; flex-direction:column; }.detail-heading { align-items:flex-start; flex-direction:column; }.table-row { grid-template-columns:minmax(150px,1fr) minmax(130px,1fr); }.table-head span:last-child,.table-row>span:last-child { display:none; } }
    @media(max-width:500px) { .list-view,.detail-view { padding-top:29px; }.masthead { padding:0 18px; }.account { gap:10px; }.class-row { grid-template-columns:minmax(155px,1fr) 95px 18px; gap:8px; }.class-head { font-size:8px; }.table-value { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }.panel { padding:15px 12px; }.student-table { overflow-x:auto; }.table-row { min-width:390px; }.table-head { min-width:390px; }.dialog { padding:26px 21px; }.large-code { font-size:24px; } }
    @media(prefers-reduced-motion:reduce) { *,*::before,*::after { scroll-behavior:auto !important; transition:none !important; } }
  `],
})
export class ClassroomsComponent {
  readonly session = inject(SessionService);
  private readonly api = inject(ClassroomsApi);
  private readonly router = inject(Router);
  readonly role = this.session.user()?.role ?? 'STUDENT';
  readonly isTeacher = computed(() => this.role === 'TEACHER');
  readonly roleLabel = computed(() => this.isTeacher() ? 'Giảng viên' : 'Sinh viên');
  readonly classrooms = signal<Classroom[]>([]);
  readonly classroom = signal<Classroom | null>(null);
  readonly students = signal<{ id: string; fullName: string; email: string; joinedAt: string }[]>([]);
  readonly chapters = signal<{ id: string; classroomId: string; name: string; orderIndex: number }[]>([]);
  readonly activeTab = signal<'students' | 'chapters' | 'questions' | 'documents'>('chapters');
  readonly questions = signal<Question[]>([]);
  readonly documents = signal<DocumentItem[]>([]);
  readonly questionStatus = signal('');
  readonly questionDialog = signal(false);
  readonly editingQuestion = signal<Question | null>(null);
  readonly questionContent = signal('');
  readonly questionType = signal<Question['type']>('SINGLE_CHOICE');
  readonly questionDifficulty = signal<Question['difficulty']>('MEDIUM');
  readonly questionOptions = signal<{ content: string; isCorrect: boolean }[]>([{ content: '', isCorrect: true }, { content: '', isCorrect: false }]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly mainDialog = signal(false);
  readonly chapterDialog = signal(false);
  readonly createdClassroom = signal<Classroom | null>(null);
  readonly copied = signal(false);
  readonly error = signal('');
  readonly dialogError = signal('');
  readonly className = signal('');
  readonly joinCode = signal('');
  readonly chapterName = signal('');
  private classroomId = '';

  constructor() {
    const match = this.router.url.match(/^\/(?:teacher|student)\/classrooms\/([^/?#]+)$/);
    if (match) {
      this.classroomId = match[1];
      this.loadDetail();
    } else {
      this.loadClassrooms();
    }
  }

  private loadClassrooms(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.list().subscribe({
      next: (response) => { this.classrooms.set(response.data); this.loading.set(false); },
      error: (error: ApiErrorResponse) => { this.error.set(this.message(error)); this.loading.set(false); },
    });
  }

  private loadDetail(): void {
    this.api.get(this.classroomId).subscribe({
      next: ({ data }) => {
        this.classroom.set(data);
        this.activeTab.set(this.isTeacher() ? 'students' : 'chapters');
        if (this.isTeacher()) { this.loadStudents(); this.loadQuestions(); this.loadDocuments(); }
        this.loadChapters();
      },
      error: (error: ApiErrorResponse) => {
        this.error.set(this.message(error));
        void this.router.navigate([`/${this.role.toLowerCase()}/classrooms`]);
      },
    });
  }

  private loadStudents(): void {
    this.api.students(this.classroomId).subscribe({
      next: ({ data }) => this.students.set(data),
      error: (error: ApiErrorResponse) => this.error.set(this.message(error)),
    });
  }

  loadQuestions(): void {
    if (!this.classroomId) return;
    const status = this.questionStatus();
    this.api.questions(this.classroomId, status ? { status } : {}).subscribe({ next: ({ data }) => this.questions.set(data), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  private loadDocuments(): void {
    if (!this.classroomId) return;
    this.api.documents(this.classroomId).subscribe({ next: ({ data }) => this.documents.set(data), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  openQuestionDialog(question?: Question): void {
    this.editingQuestion.set(question ?? null); this.questionContent.set(question?.content ?? ''); this.questionType.set(question?.type ?? 'SINGLE_CHOICE'); this.questionDifficulty.set(question?.difficulty ?? 'MEDIUM'); this.questionOptions.set(question?.options?.map((option) => ({ content: option.content, isCorrect: option.isCorrect })) ?? [{ content: '', isCorrect: true }, { content: '', isCorrect: false }]); this.dialogError.set(''); this.questionDialog.set(true);
  }
  changeQuestionType(event: Event): void { this.questionType.set(this.inputValue(event) as Question['type']); this.resetOptions(); }
  changeQuestionDifficulty(event: Event): void { this.questionDifficulty.set(this.inputValue(event) as Question['difficulty']); }
  resetOptions(): void { this.questionOptions.set(this.questionType() === 'TRUE_FALSE' ? [{ content: 'Đúng', isCorrect: true }, { content: 'Sai', isCorrect: false }] : [{ content: '', isCorrect: true }, { content: '', isCorrect: false }]); }
  addOption(): void { if (this.questionType() !== 'TRUE_FALSE' && this.questionOptions().length < 6) this.questionOptions.update((items) => [...items, { content: '', isCorrect: false }]); }
  removeOption(index: number): void { if (this.questionType() !== 'TRUE_FALSE' && this.questionOptions().length > 2) this.questionOptions.update((items) => items.filter((_, i) => i !== index)); }
  updateOption(index: number, content: string): void { this.questionOptions.update((items) => items.map((option, i) => i === index ? { ...option, content } : option)); }
  toggleOption(index: number): void { this.questionOptions.update((items) => items.map((option, i) => this.questionType() === 'SINGLE_CHOICE' || this.questionType() === 'TRUE_FALSE' ? { ...option, isCorrect: i === index } : i === index ? { ...option, isCorrect: !option.isCorrect } : option)); }
  saveQuestion(): void {
    const input = { classroomId: this.classroomId, content: this.questionContent().trim(), type: this.questionType(), difficulty: this.questionDifficulty(), options: this.questionOptions() };
    this.saving.set(true); this.dialogError.set('');
    const request = this.editingQuestion() ? this.api.updateQuestion(this.editingQuestion()!.id, input) : this.api.createQuestion(input);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({ next: ({ data }) => { this.questions.update((items) => this.editingQuestion() ? items.map((item) => item.id === data.id ? data : item) : [data, ...items]); this.questionDialog.set(false); }, error: (error: ApiErrorResponse) => this.dialogError.set(this.message(error)) });
  }
  deleteQuestion(question: Question): void { if (!confirm('Bạn có chắc muốn xóa câu hỏi này?')) return; this.api.deleteQuestion(question.id).subscribe({ next: () => this.questions.update((items) => items.filter((item) => item.id !== question.id)), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) }); }

  approveQuestion(question: Question): void {
    this.api.approveQuestion(question.id).subscribe({ next: ({ data }) => this.questions.update((items) => items.map((item) => item.id === data.id ? data : item)), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  uploadDocument(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.uploadDocument(this.classroomId, file).subscribe({ next: ({ data }) => this.documents.update((items) => [data, ...items]), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  private loadChapters(): void {
    this.api.chapters(this.classroomId).subscribe({
      next: ({ data }) => this.chapters.set(data),
      error: (error: ApiErrorResponse) => this.error.set(this.message(error)),
    });
  }

  openMainDialog(): void {
    this.dialogError.set('');
    this.className.set('');
    this.joinCode.set('');
    this.createdClassroom.set(null);
    this.mainDialog.set(true);
  }

  closeDialog(): void { this.mainDialog.set(false); this.chapterDialog.set(false); }
  setTab(tab: 'students' | 'chapters' | 'questions' | 'documents'): void { this.activeTab.set(tab); if (tab === 'questions') this.loadQuestions(); }
  inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }
  initials(value: string): string { return value.split(' ').map((part) => part[0]).join('').slice(-2).toUpperCase(); }

  private mapError(error: ApiErrorResponse, action: 'join' | 'general'): string {
    if (action === 'join' && error.error?.code === 'NOT_FOUND') return 'Không tìm thấy lớp học với mã này. Hãy kiểm tra lại mã tham gia.';
    if (action === 'join' && error.error?.code === 'CONFLICT') return 'Bạn đã tham gia lớp học này rồi.';
    if (action === 'join' && error.error?.code === 'FORBIDDEN') return 'Tài khoản của bạn không hoạt động nên không thể tham gia lớp.';
    const messages: Record<string, string> = {
      FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
      NOT_FOUND: 'Không tìm thấy lớp học.',
      UNPROCESSABLE_ENTITY: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
    };
    return messages[error.error?.code ?? ''] ?? 'Không thể kết nối đến máy chủ. Vui lòng thử lại.';
  }

  private message(error: ApiErrorResponse): string { return this.mapError(error, 'general'); }

  createClassroom(): void {
    if (!this.className().trim()) return;
    this.saving.set(true); this.dialogError.set('');
    this.api.create(this.className().trim()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: ({ data }) => { this.createdClassroom.set(data); this.classrooms.update((list) => [data, ...list]); },
      error: (error: ApiErrorResponse) => this.dialogError.set(this.message(error)),
    });
  }

  joinClassroom(): void {
    this.saving.set(true); this.dialogError.set('');
    this.api.join(this.joinCode().trim()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => { this.mainDialog.set(false); this.joinCode.set(''); this.loadClassrooms(); },
      error: (error: ApiErrorResponse) => this.dialogError.set(this.mapError(error, 'join')),
    });
  }

  async copyCreatedCode(): Promise<void> {
    const code = this.createdClassroom()?.joinCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
    } catch {
      this.dialogError.set('Không thể sao chép tự động. Vui lòng chọn và sao chép mã.');
    }
  }

  async copyJoinCode(): Promise<void> {
    const code = this.classroom()?.joinCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
    } catch {
      this.error.set('Không thể sao chép tự động. Vui lòng chọn và sao chép mã.');
    }
  }

  showCreatedClassroom(): void {
    const created = this.createdClassroom();
    if (!created) return;
    this.mainDialog.set(false);
    this.classroomId = created.id;
    void this.router.navigate([`/${this.role.toLowerCase()}/classrooms/${created.id}`]);
    this.loadDetail();
  }

  openClassroom(classroom: Classroom): void {
    this.classroomId = classroom.id;
    void this.router.navigate([`/${this.role.toLowerCase()}/classrooms/${classroom.id}`]);
    this.loadDetail();
  }

  backToList(): void {
    this.classroom.set(null);
    void this.router.navigate([`/${this.role.toLowerCase()}/classrooms`]);
    this.loadClassrooms();
  }

  addChapter(): void {
    if (!this.chapterName().trim()) return;
    this.saving.set(true); this.dialogError.set('');
    this.api.addChapter(this.classroomId, this.chapterName().trim()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: ({ data }) => { this.chapters.update((items) => [...items, data].sort((a, b) => a.orderIndex - b.orderIndex)); this.chapterDialog.set(false); this.chapterName.set(''); },
      error: (error: ApiErrorResponse) => this.dialogError.set(this.message(error)),
    });
  }
}
