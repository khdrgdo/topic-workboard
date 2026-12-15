import React, { useEffect, useId, useRef, useState } from 'react';

export const states = {
  done: { label: 'تمت', color: '#315bd1', glyph: '✓' },
  active: { label: 'لم تكتمل', color: '#6753af', glyph: '◐' },
  waiting: { label: 'تنتظر ردّاً', color: '#9a5b18', glyph: '◷' },
  blocked: { label: 'لا يمكن تنفيذها', color: '#565f74', glyph: '⊘' },
} as const;
export type Status = keyof typeof states;
const keys = Object.keys(states) as Status[];
export type Entry = { id: string; text: string; source?: string };
export type Topic = { id: string; title: string; project: string; category: string; status: Status; summary: string; next: string; entries: Entry[]; files: {name: string; body: string}[]; log: string[] };
export const emptyTopic = { title: '', project: '', category: '', status: 'active' as Status, summary: '', next: '' };
const sample = (id: string, fields: Partial<Topic>, texts: string[] = []): Topic => ({ ...emptyTopic, id: `demo-${id}`, entries: texts.map((text, i) => ({id: `msg-${id}-${i+1}`, text})), files: [], log: [], ...fields });
export const examples = [
  sample('01', { title: 'واجهة فهرس المكتبة', project: 'مكتبة الساحة', category: 'تطوير', summary: 'واجهة بسيطة للبحث عن الكتب حسب العنوان أو المؤلف.', next: 'جرّب البحث على شاشة هاتف صغيرة.', files: [{name: 'نطاق النسخة الأولى.txt', body: 'مثال خيالي: البحث بالعنوان والمؤلف، وعرض حالة التوفر.'}] }, ['نبدأ بالبحث بالعنوان والمؤلف قبل إضافة التصنيفات.', 'اتفقنا أن تعرض النتيجة اسم الكتاب والمؤلف وحالة التوفر.']),
  sample('02', { title: 'اختيار طريقة التسجيل', project: 'مكتبة الساحة', category: 'بحث', status: 'waiting', summary: 'مقارنة نموذج التسجيل برابط دعوة فردي.', next: 'انتظر الرد على عدد المشاركين.' }, ['نقارن عدد الخطوات وسهولة التسجيل.']),
  sample('03', { title: 'مخطط الصفحة الرئيسية', project: 'دليل الحدائق', category: 'تصميم', status: 'done', summary: 'تحديد ترتيب عناصر الصفحة الرئيسية.' }, ['تظهر قائمة الحدائق قبل النص التعريفي.']),
  sample('04', { title: 'قائمة مراجعة المحتوى', project: 'دليل الحدائق', category: 'تنظيم', summary: 'حصر البيانات المطلوبة قبل إدراج حديقة.' }, ['القائمة تشمل الاسم والمنطقة ومعلومات الوصول.']),
  sample('05', { title: 'خريطة اتجاهات بلا اتصال', project: 'دليل الحدائق', category: 'بحث', status: 'blocked', summary: 'لا توجد خريطة مرخّصة لدى فريق المثال.' }),
  sample('06', { title: 'أسماء أقسام المكتبة', project: 'مكتبة الساحة', category: 'تنظيم', status: 'done', summary: 'اعتمدنا أسماء الأقسام للنسخة الأولى.' }),
];
const text = (x: unknown): x is string => typeof x === 'string';
const listOf = (x: unknown, valid: (v: any) => boolean) => Array.isArray(x) && x.every(valid);
const baseValid = (t: any) => t && [t.id,t.title,t.project,t.category,t.summary,t.next].every(text) && keys.includes(t.status) && listOf(t.files, f => f && text(f.name) && text(f.body));
export function decodeTopics(raw: string, legacy = false): Topic[] {
  const data = JSON.parse(raw);
  const valid = listOf(data, t => baseValid(t) && (legacy
    ? listOf(t.notes, text) && (t.log === undefined || listOf(t.log, text))
    : listOf(t.entries, e => e && text(e.id) && text(e.text) && (e.source === undefined || text(e.source))) && listOf(t.log, text)));
  if (!valid || new Set(data.map((t: Topic) => t.id)).size !== data.length) throw new Error('Invalid topic data');
  return legacy ? data.map((t: any) => { const { notes, ...topic } = t; return { ...topic, entries: notes.map((text: string, i: number) => ({id: `${t.id}-old-${i+1}`, text})), log: t.log || [] }; }) : data;
}
const normalize = (s: string) => s.toLowerCase().normalize('NFKC').replace(/[\u0610-\u061a\u064b-\u065f\u0670ـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
export function match(t: Topic, query: string) {
  const hay = normalize([t.id,t.title,t.project,t.category,t.summary,t.next,...t.entries.flatMap(e=>[e.id,e.text,e.source || '']),...t.files.map(f=>f.name)].join(' '));
  return normalize(query).trim().split(/\s+/).every(term => hay.includes(term));
}
const num = new Intl.NumberFormat('ar-u-nu-arab');
const n = (value: number) => num.format(value);
const id = (prefix: string) => `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2,'0')).join('')}`;
const cap = (s: string, limit: number) => s.length <= limit ? s : s.slice(0,limit).trimEnd() + '…';
const single = (s: string) => s.trim().replace(/\s+/g,' ');
export function reference(t: Topic, e: Entry | undefined, opts: {title: boolean; next: boolean; excerpt: boolean; source: boolean}) {
  return [
    `مرجع ${e ? 'رسالة' : 'موضوع'} من لوحة العمل`,
    `رمز الموضوع المحلي: ${t.id}`,
    e && `رمز الرسالة المحلي: ${e.id}`,
    opts.title && `الموضوع: ${single(t.title)}`,
    opts.next && t.next && `الخطوة التالية: ${single(t.next)}`,
    opts.excerpt && e && `المقتطف: ${cap(single(e.text), 280)}`,
    opts.source && e?.source && `المرجع الأصلي (أضفته يدوياً): ${single(e.source)}`,
    'هذه الرموز للتعريف فقط، ولا تفتح المحادثة أو تسترجع رسالة محذوفة.',
  ].filter(Boolean).join('\n');
}
const iconPaths = {
  chat: <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-1-2V7a2 2 0 0 1 2-2Z"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  ring: <><circle cx="12" cy="12" r="8"/><path d="M12 4v8h8"/></>,
  edit: <path d="m4 16 12-12 4 4L8 20H4zM13 7l4 4"/>,
  link: <><path d="m10 8 3-3a4 4 0 1 1 6 6l-3 3M14 16l-3 3a4 4 0 1 1-6-6l3-3m1 5 6-6"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  arrow: <path d="M20 12H4m7-7-7 7 7 7"/>,
};
function Icon({name}: {name: keyof typeof iconPaths}) { return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>; }
function Badge({status}: {status: Status}) { return <span className={`wb-badge wb-${status}`}><span aria-hidden="true">{states[status].glyph}</span>{states[status].label}</span>; }
function Ring({topics}: {topics: Topic[]}) {
  let prior = 0;
  return <div className="wb-ring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="47" fill="none" stroke="#e8ebf3" strokeWidth="11" />{keys.map(k => {
    const size = topics.length ? topics.filter(t=>t.status===k).length/topics.length*100 : 0;
    const offset=prior; prior+=size;
    return size > 0 ? <circle key={k} cx="60" cy="60" r="47" fill="none" stroke={states[k].color} strokeWidth="11" pathLength="100" strokeDasharray={`${size===100 ? 100 : Math.max(size-Math.min(1.75,size*.18),0)} 100`} strokeDashoffset={-offset} transform="rotate(-90 60 60)"/> : null;
  })}</svg><div><strong>{n(topics.length)}</strong><span>موضوع</span></div></div>;
}
const localHash = (topic: string, entry?: string) => `#${new URLSearchParams({t:topic,...(entry ? {e: entry} : {})})}`;
function Dialog({title, close, children}: {title: string; close: ()=>void; children: React.ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null), label=useId();
  useEffect(()=>{const node=ref.current; node?.showModal(); return ()=>{ if(node?.open) node.close(); };},[]);
  return <dialog className="wb-dialog" aria-labelledby={label} ref={ref} onCancel={e=>{e.preventDefault();close();}}><div className="wb-dialog-inner"><div className="wb-dialog-head"><h2 id={label}>{title}</h2><button type="button" className="wb-control wb-icon" aria-label="إغلاق" onClick={close}><Icon name="close"/></button></div>{children}</div></dialog>;
}
export function LocalCopy({value}: {value: string}) {
  const [notice, setNotice] = useState('');
  return <><button type="button" className="wb-control wb-primary" onClick={async ()=>{try{await navigator.clipboard.writeText(value);setNotice('تم النسخ.');}catch{setNotice('تعذّر النسخ. حدّد النص وانسخه يدوياً.');}}}>نسخ</button><span role="status">{notice}</span></>;
}
type Props = { topics: Topic[]; commit: (topics: Topic[]) => boolean; preview?: boolean; storageNote: string; copy?: React.ComponentType<{value: string}> };
export function Workboard({topics,commit,preview=false,storageNote,copy: Copy=LocalCopy}: Props) {
  const [view,setView]=useState<'status'|'threads'>('status');
  const [mobileThread,setMobileThread]=useState(false);
  const [selected,setSelected]=useState('');
  const [marked,setMarked]=useState('');
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState<Status|''>('');
  const [project,setProject]=useState('');
  const [category,setCategory]=useState('');
  const [edit,setEdit]=useState<null|'new'|'topic'|'message'>(null);
  const [draft,setDraft]=useState(emptyTopic);
  const [entryDraft,setEntryDraft]=useState<Entry>({id:'',text:''});
  const [share,setShare]=useState<null|{entry?:Entry}>(null);
  const [opts,setOpts]=useState({title:true,next:false,excerpt:false,source:false});
  const [announce,setAnnounce]=useState('');
  const [notFound,setNotFound]=useState(false);
  const [saveFailed, setSaveFailed]=useState(false);
  const latest=useRef(topics);
  latest.current=topics;
  const heading=useRef<HTMLHeadingElement>(null);
  const search=useRef<HTMLInputElement>(null);
  const thread=topics.find(t=>t.id===selected);
  const projects=[...new Set(topics.map(t=>t.project).filter(Boolean))];
  const categories=[...new Set(topics.map(t=>t.category).filter(Boolean))];
  const visible=topics.filter(t=>(!status||t.status===status)&&(!project||t.project===project)&&(!category||t.category===category)&&match(t,query));
  const clear=()=>{setStatus('');setProject('');setCategory('');setQuery('');};
  function select(t:Topic) {setSelected(t.id);setMarked('');setNotFound(false);setMobileThread(true);setView('threads'); requestAnimationFrame(()=>heading.current?.focus());}
  useEffect(()=>{
    if(preview) return;
    const read=()=>{
      const p=new URLSearchParams(location.hash.slice(1)), topic=p.get('t'), entry=p.get('e');
      if(!topic){setMarked('');setNotFound(false);return;}
      const t=latest.current.find(x=>x.id===topic);
      if(!t){setNotFound(true);return;}
      setNotFound(Boolean(entry&&!t.entries.some(e=>e.id===entry))); setSelected(t.id);setMarked(entry || '');setMobileThread(true);setView('threads');
      if(entry) requestAnimationFrame(()=>document.getElementById(`wb-entry-${entry}`)?.scrollIntoView({block:'nearest'}));
    };
    read();window.addEventListener('hashchange',read);return ()=>window.removeEventListener('hashchange',read);
    // Links are resolved on launch or navigation, not when a local edit changes the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[preview]);
  const go=(v:'threads'|'status')=>{setView(v);setMobileThread(false);};
  const startTopic=(t?:Topic)=>{setDraft(t ? {title:t.title,project:t.project,category:t.category,status:t.status,summary:t.summary,next:t.next} : {...emptyTopic});setEdit(t?'topic':'new');setAnnounce('');setSaveFailed(false);};
  const startEntry=(e?:Entry)=>{setEntryDraft(e || {id:'',text:'',source:''});setEdit('message');setAnnounce('');setSaveFailed(false);};
  const closeEditor=()=>setEdit(null);
  const replace=(updated:Topic)=>commit(topics.map(t=>t.id===updated.id?updated:t));
  function saveTopic(){
    const values={...draft,title:draft.title.trim(),project:draft.project.trim(),category:draft.category.trim(),summary:draft.summary.trim(),next:draft.next.trim()};
    if(!values.title) return;
    if(edit==='new'){
      const t:Topic={...values,id:id('wb'),entries:[],files:[],log:[]};
      if(!commit([t,...topics])){setSaveFailed(true);return;}
      clear();select(t);
    } else if(thread){
      const log=values.status!==thread.status ? [`${states[thread.status].label} ← ${states[values.status].label}`, ...thread.log].slice(0,30) : thread.log;
      if(!replace({...thread,...values,log})){setSaveFailed(true);return;}
    }
    setEdit(null);setAnnounce('تم حفظ الموضوع في هذه اللوحة.');
  }
  function saveEntry(){
    if(!thread||!entryDraft.text.trim())return;
    const e={...entryDraft,id:entryDraft.id||id('msg'),text:entryDraft.text.trim(),source:entryDraft.source?.trim()};
    const entries=entryDraft.id ? thread.entries.map(old=>old.id===e.id?e:old) : [...thread.entries,e];
    if(!replace({...thread,entries})){setSaveFailed(true);return;}
    setEdit(null);setAnnounce('تم حفظ الملاحظة في الموضوع.');
  }
  function startShare(e?:Entry){setOpts({title:true,next:false,excerpt:false,source:false});setShare({entry:e});}
  const filter=(value:Status)=>{clear();setStatus(value);go('threads');requestAnimationFrame(()=>search.current?.focus());};
  const hasFilter=Boolean(status||project||category||query);
  return <section className="wb-root" dir="rtl" lang="ar" aria-label="لوحة العمل">
    <div className="wb-top"><nav aria-label="واجهة اللوحة"><button type="button" className="wb-control" aria-pressed={view==='status'} onClick={()=>go('status')}><Icon name="ring"/>الحالات</button><button type="button" className="wb-control" aria-pressed={view==='threads'} onClick={()=>go('threads')}><Icon name="chat"/>المواضيع</button></nav><button type="button" className="wb-control wb-primary" onClick={()=>startTopic()}><Icon name="plus"/>موضوع جديد</button></div>
    {notFound && <p className="wb-note" role="status">المرجع غير موجود هنا. الرابط المحلي يحتاج نفس المتصفح ونسخة البيانات التي أُنشئ فيها.</p>}
    {view==='status' ? <section className="wb-overview" aria-labelledby="wb-status-title"><div className="wb-over-head"><p className="wb-kicker">نظرة عامة</p><h2 id="wb-status-title">وين وصلت؟</h2><p>اضغط حالة عشان تظهر مواضيعها.</p></div><Ring topics={topics}/><div className="wb-status-grid">{keys.map(k=><button key={k} className={`wb-status-tile wb-${k}`} type="button" onClick={()=>filter(k)}><span className="wb-glyph" aria-hidden="true">{states[k].glyph}</span><span>{states[k].label}</span><strong>{n(topics.filter(t=>t.status===k).length)}</strong></button>)}</div><button type="button" className="wb-control wb-all" onClick={()=>{clear();go('threads');}}>عرض كل المواضيع <Icon name="arrow"/></button></section> : <div className={`wb-layout ${mobileThread?'wb-detail-open':''}`}>
      <aside className="wb-sidebar" aria-label="قائمة المواضيع"><div className="wb-side-title"><h2>المواضيع</h2><span role="status">{n(visible.length)} / {n(topics.length)}</span></div><label className="wb-search"><Icon name="search"/><input ref={search} type="search" aria-label="ابحث في المواضيع والملاحظات" placeholder="ابحث في المواضيع والملاحظات" value={query} maxLength={180} onChange={e=>setQuery(e.target.value)}/></label>
        <div className="wb-filters"><select aria-label="المشروع" value={project} onChange={e=>setProject(e.target.value)}><option value="">كل المشاريع</option>{projects.map(x=><option key={x}>{x}</option>)}</select><select aria-label="التصنيف" value={category} onChange={e=>setCategory(e.target.value)}><option value="">كل التصنيفات</option>{categories.map(x=><option key={x}>{x}</option>)}</select><select aria-label="الحالة" value={status} onChange={e=>setStatus(e.target.value as Status|'')}><option value="">كل الحالات</option>{keys.map(k=><option key={k} value={k}>{states[k].label}</option>)}</select></div>
        {hasFilter&&<button type="button" className="wb-control wb-clear" onClick={clear}>مسح الفلاتر</button>}
        <ul className="wb-thread-list">{visible.map(t=><li key={t.id}><button type="button" aria-current={selected===t.id?'true':undefined} onClick={()=>select(t)}><span className={`wb-thread-glyph wb-${t.status}`} aria-hidden="true"><Icon name="chat"/></span><span><strong dir="auto">{t.title}</strong><small dir="auto">{[t.project,states[t.status].label].filter(Boolean).join(' · ')}</small></span></button></li>)}</ul>
        {!visible.length&&<p className="wb-muted">{hasFilter?'ما في مواضيع مطابقة.':'ما في مواضيع بعد. ابدأ بموضوع جديد.'}</p>}
      </aside>
      <div className="wb-thread">{thread ? <><button type="button" className="wb-control wb-back" onClick={()=>{setMobileThread(false);requestAnimationFrame(()=>search.current?.focus());}}>رجوع للمواضيع</button><div className="wb-thread-head"><p className="wb-kicker" dir="auto">{[thread.project,thread.category].filter(Boolean).join(' / ') || 'موضوع مستقل'}</p><h2 ref={heading} tabIndex={-1} dir="auto">{thread.title}</h2><Badge status={thread.status}/><div className="wb-actions"><button type="button" className="wb-control" onClick={()=>startTopic(thread)}><Icon name="edit"/>تعديل الموضوع</button><button type="button" className="wb-control" onClick={()=>startShare()}><Icon name="link"/>مرجع الموضوع</button></div></div>
        {(thread.summary||thread.next)&&<div className="wb-brief">{thread.summary&&<div><h3>الملخص</h3><p dir="auto">{thread.summary}</p></div>}{thread.next&&<div><h3>الخطوة التالية</h3><p dir="auto">{thread.next}</p></div>}</div>}
        <div className="wb-timeline"><div className="wb-timeline-title"><h3>ملاحظات الموضوع</h3><span>{n(thread.entries.length)}</span></div><p className="wb-muted">أضف ملاحظاتك أو مقتطفات تختارها. اللوحة ما بتجيب رسائل من أي تطبيق.</p>
          {thread.entries.map((e,i)=><article key={e.id} id={`wb-entry-${e.id}`} className={`wb-entry ${marked===e.id?'wb-entry-marked':''}`}><div className="wb-entry-label">ملاحظة {n(i+1)}</div><p dir="auto">{e.text}</p>{e.source&&<p className="wb-muted">مرجع أضفته: <bdi>{e.source}</bdi></p>}<div className="wb-actions"><button type="button" className="wb-control wb-subtle" onClick={()=>startShare(e)}>مرجع الرسالة</button><button type="button" className="wb-control wb-subtle" onClick={()=>startEntry(e)} aria-label={`تعديل ملاحظة ${n(i+1)}`}>تعديل</button></div></article>)}
          <button type="button" className="wb-control wb-primary" onClick={()=>startEntry()}><Icon name="plus"/>إضافة ملاحظة</button>
        </div>
        {!!thread.files.length&&<div className="wb-extras"><h3>ملفات نصية محفوظة</h3>{thread.files.map((f,i)=><details key={i}><summary dir="auto">{f.name}</summary><pre dir="auto">{f.body}</pre></details>)}</div>}
        {!!thread.log.length&&<details className="wb-extras"><summary>سجل الحالات</summary><ol>{thread.log.map((l,i)=><li key={i}>{l}</li>)}</ol></details>}
      </>:<div className="wb-thread-placeholder"><Icon name="chat"/><h2>اختار موضوع من القائمة</h2><p>كل موضوع عنده ملخصه وملاحظاته ومراجعه.</p></div>}</div>
    </div>}
    <p className="wb-note" role="status">{announce && <strong>{announce} </strong>}{storageNote}</p>
    {edit&&<Dialog title={edit==='message'?(entryDraft.id?'تعديل الملاحظة':'ملاحظة جديدة'):edit==='new'?'موضوع جديد':'تعديل الموضوع'} close={closeEditor}><div className="wb-form">
      {saveFailed&&<p className="wb-muted" role="alert">ما قدرنا نحفظ. انسخ تعديلاتك قبل إعادة التحميل.</p>}
      {edit==='message'?<><label>ملاحظة أو مقتطف اخترته<textarea autoFocus dir="auto" rows={4} maxLength={4000} value={entryDraft.text} onChange={e=>setEntryDraft({...entryDraft,text:e.target.value})}/></label><label>معرّف أو رابط أصلي، اختياري<input dir="auto" maxLength={240} value={entryDraft.source||''} onChange={e=>setEntryDraft({...entryDraft,source:e.target.value})}/></label><button type="button" className="wb-control wb-primary" disabled={!entryDraft.text.trim()} onClick={saveEntry}>حفظ الملاحظة</button></>:<><label>عنوان الموضوع<input autoFocus dir="auto" maxLength={90} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} onKeyDown={e=>{if(e.key==='Enter')saveTopic();}}/></label><div className="wb-pair"><label>المشروع، اختياري<input dir="auto" maxLength={60} value={draft.project} onChange={e=>setDraft({...draft,project:e.target.value})}/></label><label>التصنيف، اختياري<input dir="auto" maxLength={40} value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}/></label></div><label>الحالة<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value as Status})}>{keys.map(k=><option key={k} value={k}>{states[k].label}</option>)}</select></label><label>الملخص<textarea dir="auto" rows={2} maxLength={600} value={draft.summary} onChange={e=>setDraft({...draft,summary:e.target.value})}/></label><label>الخطوة التالية<input dir="auto" maxLength={180} value={draft.next} onChange={e=>setDraft({...draft,next:e.target.value})}/></label><button type="button" className="wb-control wb-primary" disabled={!draft.title.trim()} onClick={saveTopic}>حفظ الموضوع</button></>}
    </div></Dialog>}
    {share&&thread&&<Dialog title={share.entry?'مرجع الرسالة':'مرجع الموضوع'} close={()=>setShare(null)}><p className="wb-muted">راجع النص وانسخه، وبعدها الصقه بنفسك في محادثتك على Telegram أو Signal. ما بنرسل أي شيء تلقائياً.</p><fieldset className="wb-share-options"><legend>اختار التفاصيل التي تود نسخها</legend><label><input type="checkbox" checked={opts.title} onChange={e=>setOpts({...opts,title:e.target.checked})}/> عنوان الموضوع</label>{thread.next&&<label><input type="checkbox" checked={opts.next} onChange={e=>setOpts({...opts,next:e.target.checked})}/> الخطوة التالية</label>}{share.entry&&<label><input type="checkbox" checked={opts.excerpt} onChange={e=>setOpts({...opts,excerpt:e.target.checked})}/> مقتطف من الملاحظة (حتى ٢٨٠ حرفاً قبل علامة الحذف)</label>}{share.entry?.source&&<label><input type="checkbox" checked={opts.source} onChange={e=>setOpts({...opts,source:e.target.checked})}/> المرجع الأصلي الذي أضفته</label>}</fieldset><label className="wb-output">النص الذي سيُنسخ<textarea dir="auto" readOnly rows={6} value={reference(thread,share.entry,opts)}/></label><div className="wb-actions"><Copy key={reference(thread,share.entry,opts)} value={reference(thread,share.entry,opts)}/></div><p className="wb-muted">من غير تفاصيل، الرمز للتعريف بس. المقتطف أو الخطوة التالية يساعدوا في استئناف النقاش.</p>{!preview&&<details className="wb-local-link"><summary>رابط لنفس المتصفح فقط</summary><p className="wb-muted">ما ترسل الرابط في الشات كبديل للنص. على جهاز أو متصفح تاني ما بيفتح بياناتك.</p><label className="wb-output">الرابط المحلي<input readOnly dir="ltr" value={location.origin + location.pathname + localHash(thread.id,share.entry?.id)} onFocus={e=>e.target.select()}/></label><div className="wb-actions"><Copy value={location.origin+location.pathname+localHash(thread.id,share.entry?.id)}/></div></details>}</Dialog>}
  </section>;
        }
