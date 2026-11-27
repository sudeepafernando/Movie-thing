// Set the real movie titles, editor/director names and actor nominees BEFORE opening voting.
// Keep IDs unchanged after ballots are cast. Actor nominations default to all 18 participants.
export const teams = [
 {id:'g1', name:'Group 1', movie:'Group 1 Movie', editor:'Group 1 Editor', director:'Group 1 Director', members:['Kaveen','Irushi','Chamara','Jonathan']},
 {id:'g2', name:'Group 2', movie:'Group 2 Movie', editor:'Group 2 Editor', director:'Group 2 Director', members:['Sudeepa','Shameem','Ryan','Kishorie']},
 {id:'g3', name:'Group 3', movie:'Group 3 Movie', editor:'Group 3 Editor', director:'Group 3 Director', members:['Hamaad','Dineth','Sheena','Hariharan','Sanjeethan']},
 {id:'g4', name:'Group 4', movie:'Group 4 Movie', editor:'Group 4 Editor', director:'Group 4 Director', members:['Seshini','Rahumath','Hiruni','Sathnidu','Sharmikha']}
];
export const voters = teams.flatMap(t=>t.members.map((name,i)=>({id:`${t.id}-${i+1}`,name,team:t.id})));
// Remove any non-actors from this list (by name) before deployment.
export const actorNames = voters.map(v=>v.name);
// 'normalized' = votes / eligible external voters; 'raw' = total votes.
export const teamScoring = 'normalized';
export const categories = [
 {id:'movie',name:'Best Movie',rule:'You cannot vote for your own movie.'},
 {id:'actor',name:'Best Actor',rule:'You cannot vote for yourself.'},
 {id:'editor',name:'Best Editor',rule:'You cannot vote for your own team.'},
 {id:'director',name:'Best Director',rule:'You may vote for any director, including your own.'},
 {id:'worst',name:'Worst Actor',rule:'Choose either Dineth or Kaveen.'}
];
export function optionsFor(category,voter=null){
 if(category==='actor') return voters.filter(v=>actorNames.includes(v.name)&&v.id!==voter?.id).map(v=>({id:v.id,label:v.name,detail:teams.find(t=>t.id===v.team).name}));
 if(category==='worst') return ['Dineth','Kaveen'].map(name=>({id:voters.find(v=>v.name===name).id,label:name}));
 return teams.filter(t=>!(['movie','editor'].includes(category)&&t.id===voter?.team)).map(t=>({id:t.id,label:t[category],detail:t.name}));
}
export function validateBallot(voter,votes){
 return !!votes&&typeof votes==='object'&&!Array.isArray(votes)&&Object.keys(votes).length===categories.length&&categories.every(c=>optionsFor(c.id,voter).some(o=>o.id===votes[c.id]));
}
export function tally(ballots){
 return categories.map(c=>{
  const normalized=teamScoring==='normalized'&&['movie','editor'].includes(c.id);
  const candidates=optionsFor(c.id).map(o=>{
   const eligible=voters.filter(v=>optionsFor(c.id,v).some(x=>x.id===o.id)).length;
   const count=ballots.filter(b=>b.votes[c.id]===o.id).length;
   return {...o,count,eligible,score:normalized?count/eligible:count};
  }).sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label));
  const winners=ballots.length?candidates.filter(x=>Math.abs(x.score-candidates[0].score)<1e-12).map(x=>x.label):[];
  return {...c,normalized,candidates,winners};
 });
}
