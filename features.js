const today=()=>new Date().toLocaleDateString('en-CA');
const F=(o)=>Object.fromEntries(new FormData(o));
const sel=(id,all,a)=>`<select id="${id}"><option value="">${all}</option>${a.map(x=>`<option>${esc(x)}</option>`).join('')}</select>`;
const card=(x,extra='')=>`<div class="item"><b>${esc(x.title)}</b>${x.is_premium?' ⭐ Premium':''}\n${esc([x.category,x.muscle,x.level].filter(Boolean).join(' | '))}\n${x.ingredients?'المكونات: '+esc(x.ingredients)+'\nالتحضير: ':''}${esc(x.body)}${typeof extra=='string'?extra:''}</div>`;
const needUser=()=>{if(!user){location.hash='login';return true}};
function filtered(rows,key,label,html){app.insertAdjacentHTML('beforeend',sel('flt',label,[...new Set(rows.map(x=>x[key]))])+'<div id="l"></div>');$('flt').insertAdjacentHTML('beforebegin','<input id="q" placeholder="ابحث بالاسم">');
const draw=()=>$('l').innerHTML=rows.filter(x=>(!$('flt').value||x[key]==$('flt').value)&&x.title.includes($('q').value.trim())).map(html).join('')||'لا يوجد محتوى بعد.';$('q').oninput=$('flt').onchange=draw;draw()}

pages.recipes=async()=>{const r=await list('recipes'),fav=user?(await run(db.from('favorites').select('recipe_id'))).map(x=>x.recipe_id):[];
app.innerHTML='<h2>الوصفات</h2><p>القيم الغذائية تقديرية.</p>';
filtered(r,'category','كل الوجبات',x=>card(x,`\n<small>سعرات ${esc(x.calories??'—')}، بروتين ${esc(x.protein??'—')}غ، كربوهيدرات ${esc(x.carbs??'—')}غ، دهون ${esc(x.fat??'—')}غ</small><br><button data-f="${x.id}">${fav.includes(x.id)?'★ في المفضلة':'☆ أضف للمفضلة'}</button> <button data-m="${x.id}">سجّلها في يومي</button>`));
app.onclick=async e=>{const{f,m}=e.target.dataset;if(location.hash!='#recipes'||!(f||m)||needUser())return;
if(f){const id=+f,i=fav.indexOf(id);await run(i<0?db.from('favorites').insert({recipe_id:id}):db.from('favorites').delete().eq('recipe_id',id));i<0?fav.push(id):fav.splice(i,1);e.target.textContent=i<0?'★ في المفضلة':'☆ أضف للمفضلة'}
else{const x=r.find(x=>x.id==m);await run(db.from('meals').insert({day:today(),name:x.title,calories:x.calories||0,protein:x.protein||0,carbs:x.carbs||0,fat:x.fat||0}));alert('سُجّلت الوجبة')}}};

pages.exercises=async()=>{const[e,g]=await Promise.all([list('exercises'),list('programs')]);
app.innerHTML='<h2>البرامج التدريبية</h2>'+g.map(x=>card(x)).join('')+'<p><small>ابدأ بالتدريج، وتوقف عند الألم أو الدوخة، واستشر طبيبًا إن كانت لديك حالة صحية.</small></p><h2>التمارين</h2>';
filtered(e,'muscle','كل العضلات',card)};

pages.me=async()=>{if(needUser())return;const week=new Date(Date.now()-6*864e5).toLocaleDateString('en-CA');
const[p,m,a,fv,s]=await Promise.all([run(db.from('profiles').select('*').eq('id',user.id).single()),run(db.from('meals').select('*').eq('day',today())),run(db.from('activities').select('*').gte('day',week).order('day',{ascending:false})),run(db.from('favorites').select('recipes(title)')),run(db.from('subscriptions').select('expires').eq('user_id',user.id))]);
if(p.blocked){app.textContent='حسابك موقوف. تواصل مع إدارة الموقع.';return}
const sum=k=>Math.round(m.reduce((t,x)=>t+ +x[k],0));
const rows=(t,l,f)=>l.map(x=>`<div class="item">${esc(f(x))} <button data-d="${t}" data-id="${x.id}">حذف</button></div>`).join('');
app.innerHTML=`<h2>صفحتي</h2><p>${admin?'حساب المؤسس: كل المميزات مجانًا':s[0]?.expires>=today()?'Premium حتى '+esc(s[0].expires):'العضوية المجانية'}</p>
<form id="pf" class="item"><input name="name" value="${esc(p.name)}" placeholder="الاسم" required><input name="goal" type="number" min="1000" max="6000" value="${esc(p.goal)}" placeholder="هدف السعرات (اختياري)"><button>حفظ بياناتي</button></form>
<h3>وجبات اليوم</h3><p>${sum('calories')} سعرة${p.goal?' من '+p.goal:''}، بروتين ${sum('protein')}غ، كربوهيدرات ${sum('carbs')}غ، دهون ${sum('fat')}غ</p>
<form id="mf" class="item"><input name="name" placeholder="اسم الوجبة" required>${[['calories','السعرات'],['protein','البروتين'],['carbs','الكربوهيدرات'],['fat','الدهون']].map(([n,l])=>`<input name="${n}" type="number" min="0" step="any" placeholder="${l}" required>`).join('')}<button>سجّل الوجبة</button></form>${rows('meals',m,x=>x.name+' ('+x.calories+')')}
<h3>نشاطي (آخر 7 أيام: ${a.reduce((t,x)=>t+x.minutes,0)} دقيقة)</h3><form id="af" class="item"><input name="name" placeholder="التمرين" required><input name="minutes" type="number" min="1" max="600" placeholder="الدقائق" required><button>سجّل النشاط</button></form>${rows('activities',a,x=>x.day+' '+x.name+' '+x.minutes+' د')}
<h3>مفضلتي</h3>${fv.filter(x=>x.recipes).map(x=>`<div class="item">${esc(x.recipes?.title)}</div>`).join('')||'لا توجد بعد.'}${admin?'':'<p><button id="delme">حذف حسابي نهائيًا</button></p>'}`;
if(!admin)$('delme').onclick=async()=>{if(!confirm('سيُحذف حسابك وكل بياناتك نهائيًا. متأكد؟'))return;await run(db.rpc('delete_my_account'));await db.auth.signOut({scope:'local'});location.hash='home'};
const on=(id,fn)=>$(id).onsubmit=async e=>{e.preventDefault();await run(fn(F(e.target)));render()};
on('pf',d=>db.rpc('update_profile',{new_name:d.name,new_goal:d.goal||null}));
on('mf',d=>db.from('meals').insert({...d,day:today()}));on('af',d=>db.from('activities').insert({...d,day:today()}));
app.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{await run(db.from(b.dataset.d).delete().eq('id',b.dataset.id));render()})};

pages.plans=async()=>{app.innerHTML=`<h2>مجاني بالكامل</h2><div class="item">كل محتوى الموقع ومميزاته مجانية للجميع.</div>`};
const oldPlans=async()=>{app.innerHTML=`<h2>الباقات</h2><div class="item"><b>المجانية</b>\nالوصفات والتمارين والبرامج المجانية، تسجيل الوجبات والنشاط، المفضلة.</div><div class="item"><b>⭐ Premium</b>\nكل ما سبق مع المحتوى المميز.\n${esc(S.pricing)}</div>`};

pages.reset=async()=>{if(!user){app.textContent='رابط الاستعادة غير صالح أو منتهي. اطلب رابطًا جديدًا من صفحة الدخول.';return}app.innerHTML='<h2>كلمة مرور جديدة</h2><input id="np" type="password" minlength="8" placeholder="8 أحرف على الأقل"><button id="save">حفظ</button>';
$('save').onclick=async()=>{await run(db.auth.updateUser({password:$('np').value}));alert('تم التغيير');location.hash='me'}};
const login0=pages.login;pages.login=async()=>{await login0();app.insertAdjacentHTML('beforeend',' <button id="fg">نسيت كلمة المرور</button>');
$('fg').onclick=async()=>{if(!$('e').value)return alert('اكتب بريدك أولًا');await run(db.auth.resetPasswordForEmail($('e').value,{redirectTo:location.origin+location.pathname+'?reset=1'}));alert('إن كان البريد مسجلًا فستصلك رسالة')}};

const FIELDS={recipes:['title','category','ingredients','body','calories','protein','carbs','fat'],exercises:['title','muscle','level','body'],programs:['title','level','body']};
const AR={title:'العنوان',category:'نوع الوجبة',ingredients:'المكونات',body:'طريقة التحضير أو الأداء',calories:'السعرات',protein:'البروتين',carbs:'الكربوهيدرات',fat:'الدهون',muscle:'العضلة',level:'المستوى',recipes:'تفاصيل الوصفات',exercises:'التمارين',programs:'البرامج'};
const admin0=pages.admin;pages.admin=async()=>{await admin0();if(!admin)return;
const T=Object.keys(FIELDS),data=await Promise.all(T.map(list)),[u,s]=await Promise.all([run(db.from('profiles').select('id,email')),run(db.from('subscriptions').select('*'))]);
app.insertAdjacentHTML('beforeend',`<h3>الإحصائيات</h3><div class="item">المستخدمون: ${u.length}\nاشتراكات فعّالة: ${s.filter(x=>x.expires>=today()).length}\n${T.map((t,i)=>AR[t]+': '+data[i].length).join('\n')}</div>
<h3>نص الأسعار</h3><textarea id="pr">${esc(S.pricing)}</textarea><button id="prs">حفظ السعر</button>
<h3>الاشتراكات</h3><p>اختر تاريخ الانتهاء، أو امسحه للإلغاء.</p>${u.map(x=>`<div class="item">${esc(x.email)}<input type="date" data-s="${x.id}" value="${esc(s.find(y=>y.user_id==x.id)?.expires)}"> <button data-save="${x.id}">حفظ الاشتراك</button></div>`).join('')}
${T.map((t,i)=>`<h3>${AR[t]}</h3><form class="item" data-x="${t}"><select name="id"><option value="">عنصر جديد</option>${data[i].map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>${FIELDS[t].map(f=>['body','ingredients'].includes(f)?`<textarea name="${f}" placeholder="${AR[f]}"></textarea>`:`<input name="${f}" placeholder="${AR[f]}">`).join('')}<label><input type="checkbox" name="is_premium" style="width:auto"> Premium (مدفوع)</label><br><button>حفظ</button> <button type="button">حذف المحدد</button></form>`).join('')}`);
$('prs').onclick=async()=>{await run(db.from('settings').update({pricing:$('pr').value}).eq('id',1));render()};
app.querySelectorAll('[data-save]').forEach(b=>b.onclick=async()=>{const id=b.dataset.save,v=app.querySelector(`[data-s="${id}"]`).value;await run(v?db.from('subscriptions').upsert({user_id:id,expires:v}):db.from('subscriptions').delete().eq('user_id',id));alert('تم الحفظ')});
app.querySelectorAll('[data-x]').forEach(f=>{const t=f.dataset.x,el=f.elements;
el.id.onchange=()=>{const x=data[T.indexOf(t)].find(x=>x.id==el.id.value)||{};FIELDS[t].forEach(k=>el[k].value=x[k]??'');el.is_premium.checked=!!x.is_premium};
f.onsubmit=async e=>{e.preventDefault();const{id,...d}=F(f);d.is_premium=el.is_premium.checked;['calories','protein','carbs','fat'].forEach(k=>{if(k in d)d[k]=d[k]||null});if(!d.title)return alert('اكتب العنوان');await run(id?db.from(t).update(d).eq('id',id):db.from(t).insert(d));render()};
f.querySelector('[type=button]').onclick=async()=>{if(el.id.value&&confirm('تأكيد الحذف؟')){await run(db.from(t).delete().eq('id',el.id.value));render()}}})};

if(db&&new URLSearchParams(location.search).has('reset'))db.auth.getSession().then(()=>{history.replaceState(null,'',location.pathname);location.hash='reset'});

pages.privacy=async()=>{app.innerHTML=`<h2>سياسة الخصوصية</h2><div class="item">نحفظ: بريدك واسمك وهدف السعرات، والوجبات والنشاط والمفضلة التي تسجلها، وتاريخ اشتراكك.
تُحفظ البيانات لدى خدمة Supabase.
يرى المدير من داخل الموقع أسماء المستخدمين وبريدهم واشتراكاتهم. ومالك الموقع يملك وصولًا تقنيًا لقاعدة البيانات كاملة.
لا نبيع بياناتك.
يمكنك حذف حسابك وبياناتك نهائيًا من «صفحتي».</div>`};
const block=e=>{if(pending){e.preventDefault();e.stopImmediatePropagation()}};
document.addEventListener('submit',block,true);document.addEventListener('click',e=>{if(e.target.closest('button'))block(e)},true);
document.addEventListener('focusin',e=>{const t=e.target;if(t.tagName=='TEXTAREA')t.maxLength=5000;else if(t.tagName=='INPUT'&&['text','password',''].includes(t.type))t.maxLength=t.name=='title'?150:t.id=='n'||t.name=='name'?80:150});

const FOODS={"صدر دجاج مطبوخ":[165.0,31.0,0.0,3.6],"لحم بقري قليل الدهن مطبوخ":[217.0,26.0,0.0,12.0],"تونة مصفاة بالماء":[116.0,26.0,0.0,1.0],"سمك بلطي مطبوخ":[128.0,26.0,0.0,2.7],"سلمون مطبوخ":[206.0,22.0,0.0,12.0],"ديك رومي مطبوخ":[135.0,30.0,0.0,1.0],"بيض مسلوق":[155.0,13.0,1.1,11.0],"بياض بيض":[52.0,11.0,0.7,0.2],"أرز أبيض مطبوخ":[130.0,2.7,28.0,0.3],"أرز بني مطبوخ":[123.0,2.7,26.0,1.0],"مكرونة مطبوخة":[158.0,5.8,31.0,0.9],"برغل مطبوخ":[83.0,3.1,19.0,0.2],"بطاطس مسلوقة":[87.0,1.9,20.0,0.1],"بطاطا حلوة مطبوخة":[90.0,2.0,21.0,0.2],"كينوا مطبوخة":[120.0,4.4,21.0,1.9],"خبز أسمر":[247.0,13.0,41.0,3.4],"خبز بلدي":[275.0,9.0,56.0,1.2],"شوفان جاف":[389.0,17.0,66.0,7.0],"فول مدمس":[110.0,7.6,19.0,0.4],"عدس مطبوخ":[116.0,9.0,20.0,0.4],"حمص مطبوخ":[164.0,9.0,27.0,2.6],"حليب قليل الدسم":[42.0,3.4,5.0,1.0],"زبادي يوناني":[59.0,10.0,3.6,0.4],"جبن قريش":[98.0,11.0,3.4,4.3],"جبن أبيض":[264.0,14.0,4.0,21.0],"موز":[89.0,1.1,23.0,0.3],"تفاح":[52.0,0.3,14.0,0.2],"تمر":[282.0,2.5,75.0,0.4],"فراولة":[32.0,0.7,7.7,0.3],"مانجو":[60.0,0.8,15.0,0.4],"برتقال":[47.0,0.9,12.0,0.1],"عسل":[304.0,0.3,82.0,0.0],"زبدة فول سوداني":[588.0,25.0,20.0,50.0],"لوز":[579.0,21.0,22.0,50.0],"جوز":[654.0,15.0,14.0,65.0],"زيت زيتون":[884.0,0.0,0.0,100.0],"أفوكادو":[160.0,2.0,9.0,15.0],"خيار":[15.0,0.7,3.6,0.1],"طماطم":[18.0,0.9,3.9,0.2],"خس":[15.0,1.4,2.9,0.2],"سبانخ":[23.0,2.9,3.6,0.4],"بروكلي":[35.0,2.4,7.0,0.4],"خضار مشكلة":[65.0,2.9,13.0,0.2]};
const basket=[];
pages.calc=async()=>{app.innerHTML=`<h2>حاسبة الأكل بالوزن</h2><select id="fd">${Object.keys(FOODS).map(n=>`<option>${n}</option>`).join('')}</select><input id="gm" type="number" min="1" max="5000" inputmode="decimal" placeholder="الوزن بالجرام"><button id="ad">أضف</button><div id="bk"></div><p><small>القيم تقديرية لكل صنف حسب حالته المكتوبة (مطبوخ أو جاف).</small></p>`;
const tot=()=>basket.reduce((t,[n,g])=>t.map((v,i)=>v+FOODS[n][i]*g/100),[0,0,0,0]).map(Math.round);
const line=m=>`${m[0]} سعرة، بروتين ${m[1]}غ، كارب ${m[2]}غ، دهون ${m[3]}غ`;
const draw=()=>{$('bk').innerHTML=basket.length?basket.map(([n,g],i)=>`<div class="item">${esc(n)} ${g}غ\n${line(FOODS[n].map(v=>Math.round(v*g/100)))}\n<button data-r="${i}">حذف</button></div>`).join('')+`<div class="item"><b>المجموع: ${line(tot())}</b></div><button id="log">سجّلها في يومي</button>`:'';
$('bk').querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{basket.splice(+b.dataset.r,1);draw()});
if(basket.length)$('log').onclick=async()=>{if(needUser())return;const[c,p,k,f]=tot();await run(db.from('meals').insert({day:today(),name:basket.map(x=>x[0]).join('، ').slice(0,120),calories:c,protein:p,carbs:k,fat:f}));basket.length=0;draw();alert('سُجّلت في صفحتي')}};
$('ad').onclick=()=>{const g=+$('gm').value;if(!(g>0&&g<=5000))return alert('اكتب وزنًا من 1 إلى 5000 جرام');basket.push([$('fd').value,g]);$('gm').value='';draw()};draw()};

const PLANS=[['النظام المصري',[['فول مدمس','خبز بلدي','طماطم','زيت زيتون'],['صدر دجاج مطبوخ','أرز أبيض مطبوخ','خضار مشكلة','زيت زيتون'],['جبن قريش','خبز أسمر','خيار','زيت زيتون'],['زبادي يوناني','تمر',null,'لوز']]],
['نظام البروتين العالي',[['بيض مسلوق','شوفان جاف','موز','لوز'],['لحم بقري قليل الدهن مطبوخ','مكرونة مطبوخة','خضار مشكلة','زيت زيتون'],['تونة مصفاة بالماء','بطاطس مسلوقة','خس','زيت زيتون'],['زبادي يوناني','فراولة',null,'زبدة فول سوداني']]],
['نظام السمك والديك الرومي',[['زبادي يوناني','شوفان جاف','تفاح','جوز'],['سمك بلطي مطبوخ','أرز بني مطبوخ','بروكلي','زيت زيتون'],['ديك رومي مطبوخ','بطاطا حلوة مطبوخة','سبانخ','زيت زيتون'],['جبن قريش','برتقال',null,'لوز']]]];
function mealPlan(meals,cal,pro){const fat=cal*.25/9,carb=(cal-pro*4-fat*9)/4;
const raw=meals.map(([p,c,v,f],i)=>{const s=[.25,.35,.25,.15][i],items=v?[[v,150]]:[];const got=k=>items.reduce((t,[n,g])=>t+FOODS[n][k]*g/100,0);
items.push([p,Math.min(350,pro*s*.8/FOODS[p][1]*100)]);items.push([c,Math.max(30,(carb*s-got(2))/FOODS[c][2]*100)]);items.push([f,Math.max(0,(fat*s-got(3))/FOODS[f][3]*100)]);return items});
const k=cal/raw.flat().reduce((t,[n,g])=>t+FOODS[n][0]*g/100,0);
return raw.map(m=>m.map(([n,g])=>[n,Math.round(g*k/5)*5]).filter(x=>x[1]>0))}
const sumF=a=>a.reduce((t,[n,g])=>t.map((v,i)=>v+FOODS[n][i]*g/100),[0,0,0,0]).map(Math.round);
pages.diet=async()=>{app.innerHTML=`<h2>نظامي الغذائي</h2><div class="item">لكل الأعمار. تحت 18 سنة: أكل متوازن دون تنشيف أو سعرات. الأنظمة لا تناسب الحامل والمرضع ولا من لديه مرض مزمن دون استشارة طبيب.</div>
<select id="goal"><option value="cut">تنشيف</option><option value="bulk">تضخيم</option></select><select id="sex"><option value="m">ذكر</option><option value="f">أنثى</option></select>
<input id="age" type="number" placeholder="العمر"><input id="wt" type="number" placeholder="الوزن بالكيلو"><input id="ht" type="number" placeholder="الطول بالسنتيمتر">
<select id="act"><option value="1.2">حركة قليلة</option><option value="1.375" selected>تمرين 1-3 أيام</option><option value="1.55">تمرين 3-5 أيام</option><option value="1.725">تمرين 6-7 أيام</option></select><button id="mk">اعمل نظامي</button><div id="res"></div>`;
$('mk').onclick=()=>{const a=+$('age').value,w=+$('wt').value,h=+$('ht').value,m=$('sex').value=='m',cut=$('goal').value=='cut',out=$('res');
if(!(a>=1&&a<=110))return out.textContent='اكتب العمر.';
if(a<4)return out.textContent='تغذية الأطفال دون 4 سنوات يحددها طبيب الأطفال.';
if(a<18)return out.innerHTML=`<div class="item">في سن النمو لا ننصح بتنشيف أو حساب سعرات. كُل 3 وجبات ووجبتين خفيفتين، واشرب ماءً، ونم جيدًا، ومارس رياضة تحبها. ولأي قلق بشأن الوزن راجع طبيبًا مع ولي أمرك.</div>`+[['يوم 1','بيض وخبز وخيار وحليب','أرز ودجاج وخضار','زبادي وفاكهة','فاكهة ومكسرات'],['يوم 2','فول وخبز وطماطم','مكرونة ولحم وسلطة','جبن وخبز وخضار','حليب وتمر'],['يوم 3','شوفان بالحليب والموز','سمك وأرز وسلطة','عدس وخبز','زبادي بالفراولة']].map(([d,b,l,n,s])=>`<div class="item"><b>${d}</b>\nالفطار: ${b}\nالغدا: ${l}\nالعشا: ${n}\nسناك: ${s}</div>`).join('');
if(!(w>=35&&w<=250&&h>=130&&h<=230))return out.textContent='تأكد من الوزن (35-250) والطول (130-230).';
const bmi=w/(h/100)**2;if(cut&&bmi<18.5)return out.textContent='وزنك أقل من الطبيعي، فلا ننصح بالتنشيف. اختر التضخيم أو استشر طبيبًا.';
const bmr=10*w+6.25*h-5*a+(m?5:-161);let cal=bmr*+$('act').value*(cut?(a>=65?.9:.82):1.1);cal=Math.round(Math.max(cal,m?1500:1200)/10)*10;
const pro=Math.round(Math.min(w,27*(h/100)**2)*(cut?2:1.8));
out.innerHTML=`<div class="item"><b>هدفك اليومي تقريبًا: ${cal} سعرة، بروتين ${pro}غ</b></div>`+PLANS.map(([name,meals])=>{const pl=mealPlan(meals,cal,pro),t=sumF(pl.flat());
return `<div class="item"><b>${name}</b>\n${pl.map((x,i)=>['الفطار','الغدا','العشا','سناك'][i]+': '+x.map(([n,g])=>n+' '+g+'غ').join('، ')).join('\n')}\n<b>الإجمالي: ${t[0]} سعرة، بروتين ${t[1]}غ، كارب ${t[2]}غ، دهون ${t[3]}غ</b></div>`}).join('')+(a>=65?'<div class="item">فوق 65 سنة: راجع طبيبك قبل اتباع أي نظام.</div>':'')+'<small>أرقام تقديرية. تابع وزنك أسبوعين ثم عدّل، واستشر مختص تغذية عند الحاجة، وبدّل أي صنف يسبب لك حساسية.</small>'}};
