import React, { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Wallet, ReceiptText, Users, ChartNoAxesCombined, Download, Upload, ArrowDownToLine, Trash2, Pencil, X, Save, Coins, History, ChevronDown } from 'lucide-react'

const KEY = 'daftar_almaqboudat_v1'
const currencies = ['EGP','USD','EUR','SAR','AED','KWD','QAR','GBP']
const purposes = ['سداد مديونية','مقدم شحن','سداد مستحقات','تغذية رصيد','أخرى']
const methods = ['نقدي','تحويل بنكي','تحويل محفظة إلكترونية','تحويل على ماستر الشغل','عن طريق شخص وسيط']
const empty = { receipts: [], debts: [], audits: [], nextSerial: 1, nextDebt: 1 }

function loadData() {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) || '{}') } }
  catch { return empty }
}
const money = (n, c) => `${Number(n || 0).toLocaleString('en-US',{maximumFractionDigits:2})} ${c || ''}`
const nowLocal = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2,8)}`

export default function App() {
  const [db,setDb] = useState(loadData)
  const [tab,setTab] = useState('home')
  const [query,setQuery] = useState('')
  const [showForm,setShowForm] = useState(false)
  const [editing,setEditing] = useState(null)
  const [showDebt,setShowDebt] = useState(false)
  const [notice,setNotice] = useState('')
  const [form,setForm] = useState({name:'',phone:'',date:nowLocal(),amount:'',currency:'EGP',purpose:'سداد مديونية',customPurpose:'',method:'نقدي',reference:'',bank:'',wallet:'',intermediary:'',intermediaryPhone:'',notes:'',debtId:'',denoms:[]})
  const [debtForm,setDebtForm] = useState({name:'',phone:'',amount:'',currency:'EGP',date:nowLocal(),notes:''})

  useEffect(()=>{ localStorage.setItem(KEY,JSON.stringify(db)) },[db])
  useEffect(()=>{ if(notice){const t=setTimeout(()=>setNotice(''),2600);return()=>clearTimeout(t)} },[notice])

  const totals = useMemo(()=>{
    const result = {}
    db.receipts.forEach(r=>{result[r.currency]=(result[r.currency]||0)+Number(r.amount||0)})
    return result
  },[db.receipts])

  const filtered = useMemo(()=>{
    const q=query.trim().toLowerCase()
    return [...db.receipts].sort((a,b)=>b.date.localeCompare(a.date)).filter(r=>
      !q || [r.serial,r.name,r.phone,r.purpose,r.method,r.reference].join(' ').toLowerCase().includes(q))
  },[db.receipts,query])

  const debtBalance = d => Math.max(0, Number(d.amount)-db.receipts.filter(r=>r.debtId===d.id).reduce((s,r)=>s+Number(r.amount||0),0))
  const updateForm = (k,v) => setForm(p=>({...p,[k]:v}))

  function openNew() {
    setEditing(null)
    setForm({name:'',phone:'',date:nowLocal(),amount:'',currency:'EGP',purpose:'سداد مديونية',customPurpose:'',method:'نقدي',reference:'',bank:'',wallet:'',intermediary:'',intermediaryPhone:'',notes:'',debtId:'',denoms:[]})
    setShowForm(true)
  }
  function openEdit(r) {
    setEditing(r)
    setForm({...r, date:r.date || nowLocal(), denoms:r.denoms||[]})
    setShowForm(true)
  }
  function saveReceipt(e) {
    e.preventDefault()
    if(!form.name.trim() || !Number(form.amount) || Number(form.amount)<=0){setNotice('أدخل اسم صاحب المبلغ ومبلغًا صحيحًا');return}
    if(form.method==='عن طريق شخص وسيط' && !form.intermediary.trim()){setNotice('أدخل اسم الشخص الوسيط');return}
    if(form.debtId) {
      const d=db.debts.find(x=>x.id===form.debtId)
      if(!d || d.currency!==form.currency){setNotice('عملة الدفعة يجب أن تطابق عملة المديونية');return}
      const paidOthers=db.receipts.filter(x=>x.debtId===form.debtId && x.id!==editing?.id).reduce((s,x)=>s+Number(x.amount),0)
      if(paidOthers+Number(form.amount)>Number(d.amount)){setNotice('قيمة الدفعة أكبر من المبلغ المتبقي');return}
    }
    if(editing) {
      const updated={...form,id:editing.id,serial:editing.serial,createdAt:editing.createdAt,updatedAt:new Date().toISOString()}
      const audit={id:uid(),serial:editing.serial,at:new Date().toISOString(),before:editing,after:updated}
      setDb(p=>({...p,receipts:p.receipts.map(x=>x.id===editing.id?updated:x),audits:[audit,...p.audits]}))
      setNotice('تم تعديل العملية وحفظ سجل التعديل')
    } else {
      const serial=`RCV-${String(db.nextSerial).padStart(6,'0')}`
      const item={...form,id:uid(),serial,createdAt:new Date().toISOString()}
      setDb(p=>({...p,receipts:[item,...p.receipts],nextSerial:p.nextSerial+1}))
      setNotice(`تم حفظ العملية ${serial}`)
    }
    setShowForm(false)
  }
  function saveDebt(e) {
    e.preventDefault()
    if(!debtForm.name.trim() || Number(debtForm.amount)<=0){setNotice('أدخل اسم الشخص وأصل المديونية');return}
    const item={...debtForm,id:uid(),serial:`DBT-${String(db.nextDebt).padStart(6,'0')}`,createdAt:new Date().toISOString()}
    setDb(p=>({...p,debts:[item,...p.debts],nextDebt:p.nextDebt+1}))
    setDebtForm({name:'',phone:'',amount:'',currency:'EGP',date:nowLocal(),notes:''})
    setShowDebt(false);setNotice(`تم تسجيل المديونية ${item.serial}`)
  }
  function exportBackup() {
    const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'})
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`daftar-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(a.href)
  }
  function importBackup(e) {
    const file=e.target.files?.[0];if(!file)return
    const reader=new FileReader()
    reader.onload=()=>{try{const data=JSON.parse(reader.result);if(!Array.isArray(data.receipts)||!Array.isArray(data.debts))throw Error();setDb({...empty,...data});setNotice('تم استيراد النسخة الاحتياطية بنجاح')}catch{setNotice('ملف النسخة الاحتياطية غير صالح')}}
    reader.readAsText(file);e.target.value=''
  }
  function exportCsv() {
    const rows=[['المسلسل','الاسم','الهاتف','التاريخ','المبلغ','العملة','الصفة','طريقة الاستلام','المرجع','ملاحظات'],...db.receipts.map(r=>[r.serial,r.name,r.phone,r.date,r.amount,r.currency,r.purpose,r.method,r.reference,r.notes])]
    const csv='\uFEFF'+rows.map(row=>row.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n')
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='receipts.csv';a.click();URL.revokeObjectURL(a.href)
  }
  function removeReceipt(r) {
    if(!confirm(`حذف العملية ${r.serial}؟ سيظل سجلها غير متاح بعد الحذف في هذا الإصدار.`))return
    setDb(p=>({...p,receipts:p.receipts.filter(x=>x.id!==r.id)}));setNotice('تم حذف العملية')
  }

  return <div className="app" dir="rtl">
    <header className="topbar"><div><div className="eyebrow">إدارة الأموال الواردة</div><h1>دفتر المقبوضات</h1></div><div className="brandIcon"><Wallet size={23}/></div></header>
    <main>
      {tab==='home' && <>
        <section className="hero"><div className="heroLabel">إجمالي المقبوضات المسجلة</div><div className="currencyTotals">{Object.keys(totals).length?Object.entries(totals).map(([c,v])=><div className="totalLine" key={c}><b>{money(v,c)}</b><span>{c}</span></div>):<strong>لا توجد مقبوضات بعد</strong>}</div><div className="heroFoot">{db.receipts.length} عملية مسجلة · {db.debts.length} مديونية</div></section>
        <div className="quickGrid"><button className="quick primary" onClick={openNew}><Plus/>تسجيل مقبوض</button><button className="quick" onClick={()=>setShowDebt(true)}><Users/>مديونية جديدة</button></div>
        <section className="section"><div className="sectionHead"><h2>آخر العمليات</h2><button className="linkBtn" onClick={()=>setTab('receipts')}>عرض الكل</button></div>{db.receipts.length?db.receipts.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(r=><ReceiptRow key={r.id} r={r} onClick={()=>openEdit(r)}/>):<Empty text="لم تسجل أي مقبوضات حتى الآن"/>}</section>
        <section className="section"><div className="sectionHead"><h2>المديونيات المفتوحة</h2><button className="linkBtn" onClick={()=>setTab('debts')}>عرض الكل</button></div>{db.debts.filter(d=>debtBalance(d)>0).slice(0,4).map(d=><DebtRow key={d.id} d={d} balance={debtBalance(d)}/>)}{!db.debts.some(d=>debtBalance(d)>0)&&<Empty text="لا توجد مديونيات متبقية"/>}</section>
      </>}
      {tab==='receipts' && <><div className="pageTitle"><h2>سجل المقبوضات</h2><button className="roundAdd" onClick={openNew}><Plus/></button></div><div className="search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث بالاسم أو الهاتف أو المسلسل أو المرجع"/></div>{filtered.length?filtered.map(r=><ReceiptRow key={r.id} r={r} onClick={()=>openEdit(r)}/>):<Empty text="لا توجد عمليات مطابقة"/>}</>}
      {tab==='debts' && <><div className="pageTitle"><h2>إدارة المديونيات</h2><button className="roundAdd" onClick={()=>setShowDebt(true)}><Plus/></button></div>{db.debts.length?db.debts.map(d=><div className="debtCard" key={d.id}><div className="rowBetween"><b>{d.name}</b><span className="serial">{d.serial}</span></div><div className="debtNumbers"><div><small>أصل المديونية</small><b>{money(d.amount,d.currency)}</b></div><div><small>المتبقي</small><b className={debtBalance(d)>0?'danger':'success'}>{money(debtBalance(d),d.currency)}</b></div></div><div className="progress"><i style={{width:`${Math.min(100,(1-debtBalance(d)/Number(d.amount))*100)}%`}}/></div><small>{d.phone||'بدون رقم هاتف'} · {new Date(d.date).toLocaleDateString('ar-EG')}</small><button className="payBtn" onClick={()=>{setForm({name:d.name,phone:d.phone,date:nowLocal(),amount:String(debtBalance(d)),currency:d.currency,purpose:'سداد مديونية',customPurpose:'',method:'نقدي',reference:'',bank:'',wallet:'',intermediary:'',intermediaryPhone:'',notes:'',debtId:d.id,denoms:[]});setEditing(null);setShowForm(true)}} disabled={debtBalance(d)<=0}>تسجيل دفعة لهذه المديونية</button></div>):<Empty text="لم تسجل أي مديونيات بعد"/>}</>}
      {tab==='reports' && <><div className="pageTitle"><h2>التقارير والتصدير</h2></div><div className="reportCard"><ChartNoAxesCombined/><b>ملخص المقبوضات حسب العملة</b>{Object.entries(totals).map(([c,v])=><div className="rowBetween" key={c}><span>{c}</span><b>{money(v,c)}</b></div>)}<div className="rowBetween"><span>عدد العمليات</span><b>{db.receipts.length}</b></div></div><div className="reportCard"><b>المديونيات</b><div className="rowBetween"><span>عدد المديونيات</span><b>{db.debts.length}</b></div><div className="rowBetween"><span>مديونيات متبقية</span><b>{db.debts.filter(d=>debtBalance(d)>0).length}</b></div></div><button className="wideBtn" onClick={exportCsv}><Download/>تصدير المقبوضات Excel / CSV</button><button className="wideBtn" onClick={exportBackup}><Download/>إنشاء نسخة احتياطية JSON</button><label className="wideBtn fileBtn"><Upload/>استعادة نسخة احتياطية<input type="file" accept=".json,application/json" onChange={importBackup}/></label></>}
    </main>
    <nav className="bottomNav">{[['home',Wallet,'الرئيسية'],['receipts',ReceiptText,'المقبوضات'],['debts',Users,'المديونيات'],['reports',ChartNoAxesCombined,'التقارير']].map(([id,Icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><Icon size={20}/><span>{label}</span></button>)}</nav>

    {showForm&&<div className="overlay"><form className="sheet" onSubmit={saveReceipt}><div className="sheetHead"><div><small>{editing?'تعديل عملية':'عملية جديدة'}</small><h2>{editing?editing.serial:`RCV-${String(db.nextSerial).padStart(6,'0')}`}</h2></div><button type="button" className="close" onClick={()=>setShowForm(false)}><X/></button></div>
      <Field label="اسم صاحب المبلغ" value={form.name} onChange={v=>updateForm('name',v)} required/><Field label="رقم الهاتف" value={form.phone} onChange={v=>updateForm('phone',v)} type="tel"/>
      <div className="two"><Field label="تاريخ ووقت الاستلام" value={form.date} onChange={v=>updateForm('date',v)} type="datetime-local" required/><Field label="المبلغ" value={form.amount} onChange={v=>updateForm('amount',v)} type="number" required/></div>
      <label className="field"><span>العملة</span><select value={form.currency} onChange={e=>updateForm('currency',e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="field"><span>صفة المبلغ</span><select value={form.purpose} onChange={e=>updateForm('purpose',e.target.value)}>{purposes.map(x=><option>{x}</option>)}</select></label>
      {form.purpose==='أخرى'&&<Field label="توضيح الصفة" value={form.customPurpose} onChange={v=>updateForm('customPurpose',v)}/>}
      <label className="field"><span>طريقة الاستلام</span><select value={form.method} onChange={e=>updateForm('method',e.target.value)}>{methods.map(x=><option>{x}</option>)}</select></label>
      {form.method==='تحويل بنكي'&&<Field label="اسم البنك" value={form.bank} onChange={v=>updateForm('bank',v)}/>}
      {form.method==='تحويل محفظة إلكترونية'&&<Field label="اسم / رقم المحفظة" value={form.wallet} onChange={v=>updateForm('wallet',v)}/>}
      {form.method!=='نقدي'&&<Field label="رقم مرجع / رقم العملية" value={form.reference} onChange={v=>updateForm('reference',v)}/>}
      {form.method==='عن طريق شخص وسيط'&&<><Field label="اسم الوسيط" value={form.intermediary} onChange={v=>updateForm('intermediary',v)}/><Field label="رقم هاتف الوسيط" value={form.intermediaryPhone} onChange={v=>updateForm('intermediaryPhone',v)}/></>}
      {form.method==='نقدي'&&<details className="denoms"><summary><Coins size={17}/>تفصيل الفئات النقدية (اختياري)</summary><div className="denomGrid">{[200,100,50,20,10,5,1].map(v=><label key={v}>{v} جنيه<input type="number" min="0" value={form.denoms.find(x=>x.value===v)?.count||''} onChange={e=>{const count=Number(e.target.value);updateForm('denoms',[...form.denoms.filter(x=>x.value!==v),...(count?[{value:v,count}]:[])])}}/></label>)}</div><small>إجمالي الفئات: {money(form.denoms.reduce((s,x)=>s+x.value*x.count,0),form.currency)}</small></details>}
      {form.purpose==='سداد مديونية'&&<label className="field"><span>ربط الدفعة بمديونية (اختياري)</span><select value={form.debtId} onChange={e=>{const d=db.debts.find(x=>x.id===e.target.value);setForm(p=>({...p,debtId:e.target.value,...(d?{name:d.name,phone:d.phone,currency:d.currency}: {})}))}}><option value="">بدون ربط</option>{db.debts.filter(d=>debtBalance(d)>0&&d.currency===form.currency).map(d=><option value={d.id}>{d.name} — متبقي {money(debtBalance(d),d.currency)}</option>)}</select></label>}
      <Field label="ملاحظات" value={form.notes} onChange={v=>updateForm('notes',v)}/>
      <button className="submitBtn" type="submit"><Save/>حفظ العملية</button>
      {editing&&<button className="deleteBtn" type="button" onClick={()=>removeReceipt(editing)}><Trash2/>حذف العملية</button>}
    </form></div>}
    {showDebt&&<div className="overlay"><form className="sheet" onSubmit={saveDebt}><div className="sheetHead"><div><small>تسجيل أصل مديونية</small><h2>مديونية جديدة</h2></div><button type="button" className="close" onClick={()=>setShowDebt(false)}><X/></button></div><Field label="اسم المدين" value={debtForm.name} onChange={v=>setDebtForm(p=>({...p,name:v}))} required/><Field label="رقم الهاتف" value={debtForm.phone} onChange={v=>setDebtForm(p=>({...p,phone:v}))}/><div className="two"><Field label="أصل المديونية" value={debtForm.amount} onChange={v=>setDebtForm(p=>({...p,amount:v}))} type="number" required/><label className="field"><span>العملة</span><select value={debtForm.currency} onChange={e=>setDebtForm(p=>({...p,currency:e.target.value}))}>{currencies.map(c=><option>{c}</option>)}</select></label></div><Field label="تاريخ المديونية" value={debtForm.date} onChange={v=>setDebtForm(p=>({...p,date:v}))} type="datetime-local"/><Field label="ملاحظات" value={debtForm.notes} onChange={v=>setDebtForm(p=>({...p,notes:v}))}/><button className="submitBtn"><Save/>حفظ المديونية</button></form></div>}
    {notice&&<div className="toast">{notice}</div>}
  </div>
}

function Field({label,value,onChange,type='text',required=false}) {
  return <label className="field"><span>{label}</span><input type={type} value={value??''} onChange={e=>onChange(e.target.value)} required={required} step={type==='number'?'0.01':undefined} min={type==='number'?'0':undefined}/></label>
}
function ReceiptRow({r,onClick}) {
  return <button className="receiptRow" onClick={onClick}><div className="receiptIcon"><ReceiptText size={19}/></div><div className="receiptMain"><b>{r.name}</b><small>{r.serial} · {r.purpose==='أخرى'?(r.customPurpose||'أخرى'):r.purpose} · {r.method}</small><small>{new Date(r.date).toLocaleString('ar-EG')}</small></div><div className="receiptAmount"><b>{money(r.amount,r.currency)}</b><small>عرض التفاصيل</small></div></button>
}
function DebtRow({d,balance}) {
  return <div className="debtMini"><div><b>{d.name}</b><small>{d.serial}</small></div><div><b>{money(balance,d.currency)}</b><small>المتبقي</small></div></div>
}
function Empty({text}) { return <div className="empty"><ReceiptText size={28}/><span>{text}</span></div> }
