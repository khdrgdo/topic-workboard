import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { examples, Topic, Workboard } from './Workboard';
import './style.css';
import './shell.css';

const storageKey = 'topic-workboard.v1';
const baseNote = 'التعديلات مرتبطة بهذا المتصفح، ولا تتزامن مع أجهزة أخرى.';
function init(): { items: Topic[]; note: string } {
  try {
    const raw = localStorage.getItem(storageKey);
    const items = raw ? JSON.parse(raw) : examples;
    if (!Array.isArray(items) || items.length > 10 || !items.every(t => t && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.project === 'string' && typeof t.category === 'string' && ['active','waiting','done'].includes(t.status) && typeof t.summary === 'string' && typeof t.next === 'string' && Array.isArray(t.notes) && t.notes.every((n: unknown) => typeof n === 'string') && Array.isArray(t.files) && t.files.every((f: any) => f && typeof f.name === 'string' && typeof f.body === 'string') && (!t.log || Array.isArray(t.log) && t.log.every((n: unknown) => typeof n === 'string')))) {
      return { items: examples, note: 'تعذّرت قراءة التعديلات السابقة. تظهر الأمثلة الأصلية.' };
    }
    return { items, note: baseNote };
  } catch { return { items: examples, note: 'الحفظ المحلي غير متاح. قد تختفي التعديلات عند الإغلاق.' }; }
}
function App() {
  const [model, setModel] = useState(init);
  const commit = (items: Topic[]) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
      setModel({ items, note: 'تم الحفظ في هذا المتصفح فقط.' });
    } catch { setModel({ items, note: 'تعذّر الحفظ. التعديلات متاحة لحد ما تقفل الصفحة.' }); }
  };
  return <main className="wb-shell"><header><p className="wb-shell-kicker">نسخة تجريبية</p><h1>لوحة المشاريع والمواضيع</h1><p>شوف وين وصل كل موضوع، شنو الخطوة الجاية، وأي ملفات مرتبطة بيه.</p></header><aside className="wb-shell-notice"><strong>أمثلة خيالية فقط</strong><p>غير متصلة بمحادثاتك أو ملفاتك، وما فيها دردشة ذكاء اصطناعي.</p></aside><Workboard topics={model.items} commit={commit} ready storageNote={model.note}/></main>;
}

createRoot(document.getElementById('root')!).render(<App/>);
