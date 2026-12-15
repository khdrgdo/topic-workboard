import React, { useEffect, useRef, useState } from 'react';

const states = { active: 'قيد التنفيذ', waiting: 'في الانتظار', done: 'مكتمل' } as const;
const categories = ['تطوير', 'بحث', 'تصميم', 'تنظيم'] as const;
type Status = keyof typeof states;
type Category = typeof categories[number];
type SampleFile = { name: string; body: string };
export type Topic = { id: string; title: string; project: string; category: Category; status: Status; summary: string; next: string; notes: string[]; files: SampleFile[]; log?: string[] };
export const examples: Topic[] = [
  { id: 'demo-01', title: 'واجهة فهرس المكتبة', project: 'مكتبة الساحة', category: 'تطوير', status: 'active', summary: 'واجهة بسيطة للبحث في الكتب حسب العنوان أو المؤلف.', next: 'جرّب البحث على شاشة بعرض صغير.', notes: ['الفكرة: نتيجة البحث تعرض عنوان الكتاب والمؤلف وحالة التوفر.', 'القرار: نبدأ بقائمة بسيطة قبل إضافة التصنيفات.'], files: [{ name: 'نطاق النسخة الأولى.txt', body: 'ملف تجريبي\n\n• بحث بالعنوان أو المؤلف\n• قائمة نتائج واضحة\n• رسالة مفيدة عند عدم العثور على نتيجة' }] },
  { id: 'demo-02', title: 'اختيار طريقة التسجيل', project: 'مكتبة الساحة', category: 'بحث', status: 'waiting', summary: 'مقارنة نموذج التسجيل برابط دعوة فردي.', next: 'تحديد عدد المستخدمين في التجربة.', notes: ['لم يُعتمد أي خيار بعد. المقارنة تركز على خطوات التسجيل.'], files: [{ name: 'معايير المقارنة.txt', body: 'ملف تجريبي\n\nسهولة التسجيل، عدد الخطوات، والوقت اللازم للدعم.' }] },
  { id: 'demo-03', title: 'مخطط الصفحة الرئيسية', project: 'دليل الحدائق', category: 'تصميم', status: 'done', summary: 'تحديد ترتيب عناصر الصفحة الرئيسية للزائر.', next: 'لا توجد خطوة مفتوحة في هذا الموضوع.', notes: ['القرار: تظهر قائمة الحدائق قبل أي نص تعريفي طويل.'], files: [{ name: 'ملاحظات التصميم.txt', body: 'ملف تجريبي\n\nالبحث أولاً، يليه أقرب المحتوى للزائر ثم معلومات الدليل.' }] },
  { id: 'demo-04', title: 'قائمة مراجعة المحتوى', project: 'دليل الحدائق', category: 'تنظيم', status: 'active', summary: 'حصر البيانات المطلوبة قبل إدراج أي حديقة في الدليل.', next: 'اختبار القائمة على ثلاثة أمثلة خيالية.', notes: ['تشمل القائمة الاسم والمنطقة ومعلومات الوصول.'], files: [] },
];

const digits = new Intl.NumberFormat('ar-u-nu-arab');
const norm = (s: string) => s.toLowerCase().normalize('NFKC').replace(/[\u0610-\u061A\u064B-\u065F\u0670ـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
const iconPaths = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  arrow: <path d="M20 12H4m7-7-7 7 7 7"/>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>,
  file: <><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
};
function Icon({name}: {name: keyof typeof iconPaths}) { return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>; }
function Badge({status}: {status: Status}) { return <span className={'wb-badge wb-' + status}><i aria-hidden="true" />{states[status]}</span>; }

type Props = { topics: Topic[]; commit: (topics: Topic[]) => void; ready: boolean; storageNote: string };
export function Workboard({ topics, commit, ready, storageNote }: Props) {
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [category, setCategory] = useState<Category | ''>('');
  const [project, setProject] = useState('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'topics' | 'projects'>('topics');
  const [selected, setSelected] = useState('');
  const [tab, setTab] = useState<'summary' | 'notes' | 'files'>('summary');
  const [openFile, setOpenFile] = useState('');
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ title: '', project: '', category: categories[0] as Category, summary: '', next: '' });
  const [message, setMessage] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const detail = topics.find(t => t.id === selected);
  const projects = [...new Set(topics.map(t => t.project))];
  const counts = { active: 0, waiting: 0, done: 0 };
  topics.forEach(t => counts[t.status]++);
  const terms = norm(query.trim()).split(/\s+/).filter(Boolean);
  const visible = topics.filter(t => (!project || t.project === project) && (!category || t.category === category) && (status === 'all' || t.status === status) && terms.every(term => norm([t.title, t.project, t.category, t.summary, t.next, ...t.notes, ...t.files.map(f => f.name)].join(' ')).includes(term)));
  const showDialog = Boolean(detail || adding);
  useEffect(() => {
    const node = dialog.current;
    if (showDialog && node && !node.open) node.showModal();
    if (!showDialog && node?.open) node.close();
  }, [showDialog]);
  const close = () => { setSelected(''); setAdding(false); setOpenFile(''); };
  const openTopic = (id: string) => { setTab('summary'); setOpenFile(''); setSelected(id); setMessage(''); };
  function clearFilters() { setStatus('all'); setCategory(''); setProject(''); setQuery(''); }
  function changeStatus(value: Status) {
    if (!ready || !detail || detail.status === value) return;
    commit(topics.map(t => t.id !== detail.id ? t : { ...t, status: value, log: [`تغيّرت الحالة من «${states[t.status]}» إلى «${states[value]}».`, ...(t.log || [])].slice(0, 3) }));
    setMessage(`الحالة الآن: ${states[value]}.`);
  }
  function addTopic() {
    const title = draft.title.trim();
    const name = draft.project.trim();
    if (!title || !name || !ready || topics.length >= 10) return;
    commit([{ id: `local-${globalThis.crypto.getRandomValues(new Uint32Array(2)).join('-')}`, title, project: name, category: draft.category, status: 'waiting', summary: draft.summary.trim() || 'لم يُكتب وصف بعد.', next: draft.next.trim(), notes: [], files: [], log: ['تمت إضافة الموضوع في هذه التجربة.'] }, ...topics]);
    close(); clearFilters(); setView('topics'); setMessage('تمت إضافة الموضوع.');
  }
  return <div className="wb-root" dir="rtl" lang="ar">
    <div className="wb-toolbar"><nav aria-label="أقسام اللوحة" className="wb-switch"><button type="button" aria-pressed={view === 'topics'} onClick={() => setView('topics')}><Icon name="grid"/> المواضيع</button><button type="button" aria-pressed={view === 'projects'} onClick={() => setView('projects')}><Icon name="folder"/> المشاريع</button></nav><button type="button" className="wb-primary" disabled={!ready || topics.length >= 10} onClick={() => { setDraft({ title: '', project: projects[0] || '', category: categories[0], summary: '', next: '' }); setMessage(''); setAdding(true); }}><Icon name="plus"/> موضوع جديد</button></div>
    <div className="wb-stats" aria-label="ملخص الحالات">{(Object.keys(states) as Status[]).map(k => <button type="button" key={k} className="wb-stat" aria-pressed={view === 'topics' && status === k} aria-label={`${states[k]}: ${digits.format(counts[k])}`} onClick={() => {setView('topics'); setStatus(status === k && view === 'topics' ? 'all' : k);}}><span className={'wb-stat-label wb-' + k}><i aria-hidden="true" />{states[k]}</span><strong>{digits.format(counts[k])}</strong></button>)}</div>
    {view === 'topics' ? <section aria-labelledby="wb-topics-title">
      <div className="wb-section-head"><h2 id="wb-topics-title">المواضيع</h2><span aria-live="polite">{digits.format(visible.length)} من {digits.format(topics.length)}</span></div>
      <div className="wb-search"><Icon name="search"/><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="ابحث في العناوين والتفاصيل…" aria-label="ابحث في المواضيع" /></div>
      <div className="wb-filters"><select aria-label="التصنيف" value={category} onChange={e => setCategory(e.target.value as Category | '')}><option value="">كل التصنيفات</option>{categories.map(c => <option key={c}>{c}</option>)}</select><select aria-label="المشروع" value={project} onChange={e => setProject(e.target.value)}><option value="">كل المشاريع</option>{projects.map(p => <option key={p}>{p}</option>)}</select></div>
      {(status !== 'all' || category || project || query) && <div className="wb-filter-note">{status !== 'all' && <Badge status={status}/>}<button type="button" className="wb-link" onClick={clearFilters}>مسح الفلاتر</button></div>}
      <ul className="wb-list">{visible.map(t => <li key={t.id}><button type="button" className="wb-topic" onClick={() => openTopic(t.id)}><span className="wb-item-meta"><span>{t.project} <span aria-hidden="true">·</span> {t.category}</span><Badge status={t.status}/></span><strong className="wb-item-title file-hover-underline">{t.title}</strong><span className="wb-item-summary">{t.summary}</span><span className="wb-item-foot"><span><Icon name="file"/> {t.files.length === 0 ? 'بلا ملفات' : t.files.length === 1 ? 'ملف واحد' : `${digits.format(t.files.length)} ملفات`}</span><Icon name="arrow"/></span></button></li>)}</ul>
      {!visible.length && <div className="wb-empty"><strong>ما في مواضيع مطابقة</strong><p>جرّب كلمة ثانية أو امسح الفلاتر.</p><button type="button" className="wb-link" onClick={clearFilters}>عرض كل المواضيع</button></div>}
    </section> : <section aria-labelledby="wb-projects-title"><div className="wb-section-head"><h2 id="wb-projects-title">المشاريع</h2><span>{digits.format(projects.length)} مشاريع</span></div><ul className="wb-list">{projects.map(p => {const items = topics.filter(t => t.project === p); return <li key={p}><button type="button" className="wb-topic" onClick={() => {clearFilters(); setProject(p); setView('topics');}}><span className="wb-item-meta"><Icon name="folder"/><Icon name="arrow"/></span><strong className="wb-item-title file-hover-underline">{p}</strong><span className="wb-item-summary">{digits.format(items.length)} مواضيع · {digits.format(items.filter(t => t.status === 'done').length)} مكتمل</span></button></li>;})}</ul></section>}
    <p className="wb-storage" role="status">{message && <strong>{message} </strong>}{storageNote}{topics.length >= 10 && ' وصلت للحد الأقصى: ١٠ مواضيع.'}</p>
    <dialog className="wb-dialog" aria-labelledby="wb-dialog-title" ref={dialog} onCancel={e => {e.preventDefault(); close();}}>
      <div className="wb-dialog-inner"><div className="wb-dialog-top"><span>{adding ? 'نسخة تجريبية' : detail?.project}</span><button type="button" aria-label="إغلاق" className="wb-icon-control" onClick={close}><Icon name="close"/></button></div>
      {adding ? <><h2 id="wb-dialog-title">موضوع جديد</h2><p>استخدم معلومات تجريبية فقط.</p><div className="wb-editor"><label>العنوان <input required maxLength={60} value={draft.title} onChange={e => setDraft({...draft, title:e.target.value})}/></label><label>المشروع <input required maxLength={40} value={draft.project} onChange={e => setDraft({...draft, project:e.target.value})}/></label><label>التصنيف <select value={draft.category} onChange={e => setDraft({...draft, category:e.target.value as Category})}>{categories.map(c => <option key={c}>{c}</option>)}</select></label><label>الملخص <textarea maxLength={140} rows={2} value={draft.summary} onChange={e => setDraft({...draft, summary:e.target.value})}/></label><label>الخطوة الجاية <input maxLength={100} value={draft.next} onChange={e => setDraft({...draft, next:e.target.value})}/></label><button type="button" className="wb-primary" disabled={!ready || !draft.title.trim() || !draft.project.trim()} onClick={addTopic}>إضافة الموضوع</button></div></> : detail && <><h2 id="wb-dialog-title">{detail.title}</h2><div className="wb-detail-meta"><Badge status={detail.status}/><span>{detail.category}</span></div><div className="wb-switch wb-detail-nav" aria-label="محتوى الموضوع">{([['summary','نظرة عامة'],['notes','السجل'],['files','الملفات']] as const).map(([key,label]) => <button type="button" key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}</div>
        {tab === 'summary' && <div className="wb-detail-body"><h3>الملخص</h3><p>{detail.summary}</p><h3>الخطوة الجاية</h3><p>{detail.next || 'لسه ما اتحددت.'}</p><h3>حالة الموضوع</h3><div className="wb-switch wb-state-options">{(Object.keys(states) as Status[]).map(k => <button type="button" key={k} aria-pressed={detail.status === k} disabled={!ready} onClick={() => changeStatus(k)}>{states[k]}</button>)}</div><span className="wb-inline-status" role="status">{message}</span></div>}
        {tab === 'notes' && <div className="wb-detail-body"><h3>ملاحظات وقرارات</h3>{detail.notes.length ? <ul>{detail.notes.map((n,i) => <li key={i}>{n}</li>)}</ul> : <p>ما في ملاحظات لهذا الموضوع.</p>}<h3>آخر تغييرات الحالة</h3>{detail.log?.length ? <ul>{detail.log.map((n,i) => <li key={i}>{n}</li>)}</ul> : <p>الحالة لم تتغير في هذه التجربة.</p>}</div>}
        {tab === 'files' && <div className="wb-detail-body"><h3>ملفات تجريبية</h3>{detail.files.length ? detail.files.map(f => <div key={f.name}><button type="button" className="wb-file" aria-expanded={openFile === f.name} onClick={() => setOpenFile(openFile === f.name ? '' : f.name)}><Icon name="file"/><bdi>{f.name}</bdi><span>{openFile === f.name ? 'إخفاء' : 'عرض'}</span></button>{openFile === f.name && <pre className="wb-file-body">{f.body}</pre>}</div>) : <p>ما في ملفات مرتبطة بهذا الموضوع.</p>}</div>}
      </>}
      </div>
    </dialog>
  </div>;
}
