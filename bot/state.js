const {DatabaseSync}=require('node:sqlite'),fs=require('fs');const db=new DatabaseSync(process.argv[2],{readOnly:true});
const s=db.prepare("select staticData from workflow_entity where id='FamilyBot0000001'").get().staticData;if(process.argv[3])fs.writeFileSync(process.argv[3],s);
const x=JSON.parse(JSON.parse(s).global.db);console.log({shop:x.shop.length,prices:Object.keys(x.prices).length,alarms:x.alarms.length,chores:x.chores.length,events:x.events?.length});
console.log('failed runs:',db.prepare("select count(*) c from execution_entity where workflowId='FamilyBot0000001' and status not in ('success','running')").get().c);
