'use strict';
// Only the host translates authored data/domain observations into the public Pico API.
const Pico=require('../pico-support/index.js');
if(Pico.API_VERSION!==1||Pico.VERSION!=='1.0.0')throw Error('PICO_DEPENDENCY_VERSION_MISMATCH');
function createPicoAdapter({pack,session}){
 const pico=Pico.createPicoSupport();
 function sync({state,line,event,notice=''}){
  const base={apiVersion:1,key:session+'/'+state.scene+'/'+state.index};
  if(state.status==='QUESTION'){
   const step=pack.scenes[state.scene].steps[state.index],q=pack.challenges[step.id],observation=state.question;
   return pico.update({...base,mode:'question',goalJa:q.goalJa,hints:q.hints,notice,speech:{state:observation.state==='LISTENING'?'listening':'ready',recognizedText:observation.recognizedText,feedbackJa:observation.feedbackJa,decision:event?.type||null}});
  }
  if(state.status==='READY'&&line)return pico.update({...base,mode:'story',english:(line.speaker?line.speaker+'：':'')+line.text,japanese:line.supportText});
  pico.update({...base,mode:'inactive'});return null;
 }
 return {sync,act:type=>pico.act(type),screen:pico.screen,reset:pico.reset};
}
module.exports={createPicoAdapter};
