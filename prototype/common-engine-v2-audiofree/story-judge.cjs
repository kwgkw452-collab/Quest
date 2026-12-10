'use strict';
// Bootstrap policy only; runner, question rules and all other services are unchanged.
const {judge}=require('./judge.cjs');
const {judgeMinimal}=require('./minimal-judge.cjs');
function judgeForStory(id){return id==='S008'?judgeMinimal:judge;}
module.exports={judgeForStory};
