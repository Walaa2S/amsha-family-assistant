const {DatabaseSync}=require('node:sqlite');const f=t=>t?new Date(t+108e5).toISOString().slice(0,16).replace('T',' '):'not set';
const db=new DatabaseSync(process.argv[2],{readOnly:true});const w=db.prepare('select active,staticData s from workflow_entity where id=?').get('FamilyBot0000001');
const a=JSON.parse(JSON.parse(w.s).global.db).alarms;console.log('active',w.active);a.forEach(x=>console.log(x.n,'| wake',f(x.base),'| broadcast',f(x.pre),'(Bahrain)'));
console.log(db.prepare("select id,status,startedAt from execution_entity where workflowId='FamilyBot0000001' order by id desc limit 2").all().map(x=>`${x.id} ${x.status} ${x.startedAt}`).join('\n'));process.exit(a.every(x=>!x.wake||x.pre)?0:3);
