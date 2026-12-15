import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {decodeTopics, examples, Topic, Workboard} from './Workboard';
import './style.css';
import './shell.css';

const key='topic-workboard.v2';
const legacy='topic-workboard.v1';
const localNote='البيانات محفوظة في هذا المتصفح فقط. لا حساب ولا مزامنة.';
type Model = {topics:Topic[]; raw:string|null; note:string; readable:boolean};
function load():Model {
  try {
    const raw=localStorage.getItem(key), old=raw===null ? localStorage.getItem(legacy) : null;
    return {topics:raw!==null?decodeTopics(raw):old!==null?decodeTopics(old,true):[],raw,note:old!==null?'تمت قراءة بيانات النسخة السابقة من هذا المتصفح. '+localNote:localNote,readable:true};
  } catch {return {topics:[],raw:null,note:'تعذّرت قراءة التخزين المحلي. لم نغيّر البيانات القديمة. التعديلات في هذه الجلسة فقط.',readable:false};}
}
function App(){
  const [model, update]=useState(load);
  const [message,setMessage]=useState('');
  const [conflict, setConflict]=useState(false);
  const initial=useRef(model);
  useEffect(()=>{
    const check=(e: StorageEvent)=>{
      if(e.key!==key&&e.key!==legacy&&e.key!==null)return;
      if(!initial.current.readable)return;
      if(localStorage.getItem(key)!==initial.current.raw || e.key===legacy || e.key===null){
        setConflict(true);setMessage('تغيّرت البيانات في نافذة ثانية. أعد تحميل الصفحة قبل الحفظ.');
      }
    };
    addEventListener('storage',check);return ()=>removeEventListener('storage',check);
  },[]);
  function commit(topics:Topic[]){
    if(conflict)return false;
    if(!model.readable){update({...model,topics});return true;}
    try {
      if(localStorage.getItem(key)!==model.raw){setConflict(true);setMessage('تغيّرت البيانات في نافذة ثانية. أعد تحميل الصفحة قبل الحفظ.');return false;}
      const raw=JSON.stringify(topics);localStorage.setItem(key,raw);
      const next={topics,raw,note:localNote,readable:true};initial.current=next;update(next);return true;
    }catch{setMessage('تعذّر الحفظ المحلي. لم تُحفظ هذه التغييرات؛ تأكد من توفر مساحة التخزين أو سماح المتصفح بالحفظ.');return false;}
  }
  return <main className="wb-shell">
    <header><p className="wb-shell-kicker"><span className="wb-shell-mark" aria-hidden="true">◈</span> لوحة العمل</p><h1>مشاريعك، موضوع بموضوع</h1><p>رتّب الملاحظات، شوف الحالة، وارجع للسياق من غير ما تعيد الحكاية.</p></header>
    {message&&<p className="wb-shell-warning" role="alert">{message}</p>}
    {!model.topics.length&&<aside className="wb-shell-notice"><span>مساحة جديدة وفارغة</span><button type="button" className="wb-control" onClick={()=>commit(examples)}>تحميل أمثلة خيالية</button></aside>}
    <Workboard topics={model.topics} commit={commit} storageNote={model.note}/>
    <footer>تطبيق مستقل. البيانات غير مشفّرة داخل المتصفح؛ لا تحفظ أسراراً أو بيانات حساسة، ولا تعتمد عليه كنسختك الوحيدة.</footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
