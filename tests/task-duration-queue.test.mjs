import test from 'node:test';
import assert from 'node:assert/strict';
import { TASK_TIMER_INITIAL_STATE as INITIAL, mellowtimeReducer as reduce, INITIAL_STATE as LEGACY } from '../src/context/mellowtime-reducer.ts';
import { totalTaskFocusMs, totalTaskPlanMs, durationsForTask } from '../src/context/mellowtime-task-queue.ts';
import { serializeFocusSession, restoreFocusSession } from '../src/context/mellowtime-timer-session.ts';
import { serializeWorkspace, restoreWorkspace } from '../src/context/mellowtime-persistence.ts';
import { exportBackup, parseBackup } from '../src/context/mellowtime-backup.ts';

const m = 60_000, start = new Date(2026, 11, 30, 10).getTime();
const task = (id, focusMinutes, restMinutes) => ({ id, title: id, createdAt: start, completed: false, focusMinutes, restMinutes });
const initial = (tasks=[task('SQL',60,10),task('English',45,5)], settings={}) => ({
  ...INITIAL, tasks, activeTaskId:tasks[0]?.id??null, taskQueue:null, settings:{...INITIAL.settings,...settings}
});
const step=(s,type,delta,extra={})=>reduce(s,{type,now:start+delta,...extra});
const begin=(s=initial())=>step(s,'TOGGLE_RUNNING',0);
const elapsed=s=>Object.values(s.focusByDay).reduce((a,b)=>a+b,0);
const reopen=(s,delta)=>restoreFocusSession(serializeFocusSession(s),restoreWorkspace(serializeWorkspace(s),INITIAL),start+delta);

test('105-minute total, separate 10-minute rest, next 45-minute focus, then final rest and stop',()=>{
  let s=initial();assert.equal(totalTaskFocusMs(s),105*m);
  s=begin(s);assert.equal(s.remainingMs,60*m);assert.equal(totalTaskFocusMs(s),105*m);
  s=step(s,'TICK',30*m);assert.equal(totalTaskFocusMs(s),75*m);assert.equal(elapsed(s),30*m);
  s=step(s,'TICK',60*m);assert.equal(s.mode,'shortBreak');assert.equal(s.remainingMs,10*m);assert.equal(totalTaskFocusMs(s),45*m);
  assert.equal(s.tasks[0].completed,true);assert.equal(s.activeTaskId,'English');
  s=step(s,'TICK',70*m);assert.equal(s.mode,'focus');assert.equal(s.remainingMs,45*m);
  s=step(s,'TICK',115*m);assert.equal(s.mode,'shortBreak');assert.equal(s.remainingMs,5*m);assert.equal(s.tasks[1].completed,true);
  s=step(s,'TICK',120*m);assert.equal(s.mode,'focus');assert.equal(s.endsAt,null);assert.equal(totalTaskFocusMs(s),0);assert.equal(elapsed(s),105*m);
  s=step(s,'TICK',1000*m);assert.equal(elapsed(s),105*m);assert.equal(s.endsAt,null);
});
test('one delayed tick catches up across several phases and stops; no extra cycles',()=>{
  const s=step(begin(),'TICK',260*m);assert.equal(s.endsAt,null);assert.equal(elapsed(s),105*m);assert.equal(totalTaskFocusMs(s),0);
});
test('manual pause freezes aggregate and restart does not reset current task',()=>{
  let s=step(begin(),'PAUSE',7*m+123);assert.equal(totalTaskFocusMs(s),98*m-123);assert.equal(s.endsAt,null);
  s=step(s,'TOGGLE_RUNNING',20*m);assert.equal(s.endsAt,start+73*m-123);assert.equal(elapsed(s),7*m+123);
});
test('manual rest holds remaining tasks and uses selected task break, then resumes exact remaining',()=>{
 let s=step(begin(),'START_REST',5*m,{minutes:1});assert.equal(s.remainingMs,10*m);assert.equal(totalTaskFocusMs(s),100*m);
 s=step(s,'SET_MODE',6*m,{mode:'focus'});assert.equal(s.remainingMs,55*m);assert.equal(totalTaskFocusMs(s),100*m);assert.equal(elapsed(s),5*m);
});
test('no tasks does not start; zero-minute rest skips directly to next task',()=>{
 let s=begin(initial([]));assert.equal(totalTaskFocusMs(s),0);assert.equal(s.endsAt,null);
 s=begin(initial([task('A',1,0),task('B',2,0)]));s=step(s,'TICK',m);assert.equal(s.mode,'focus');assert.equal(s.activeTaskId,'B');assert.equal(s.remainingMs,2*m);
 s=step(s,'TICK',3*m);assert.equal(s.endsAt,null);assert.equal(elapsed(s),3*m);
});
test('setting off pauses at the phase boundary; starting again runs correct phase',()=>{
 let s=step(begin(initial(undefined,{autoAdvance:false})),'TICK',65*m);
 assert.equal(s.mode,'shortBreak');assert.equal(s.endsAt,null);assert.equal(s.remainingMs,10*m);
 s=step(s,'TOGGLE_RUNNING',65*m);assert.equal(s.endsAt,start+75*m);
});
test('reopen while closed across deadline restores current task & history exactly once',()=>{
 let s=step(begin(),'TICK',10*m);s=reopen(s,73*m);
 assert.equal(s.activeTaskId,'English');assert.equal(s.mode,'focus');assert.equal(s.remainingMs,42*m);assert.equal(elapsed(s),63*m);
 s=reopen(s,73*m);assert.equal(elapsed(s),63*m);assert.equal(s.tasks[0].completed,true);
 s=reopen(s,200*m);assert.equal(elapsed(s),105*m);assert.equal(s.endsAt,null);assert.equal(s.tasks[1].completed,true);
 s=reopen(s,200*m);assert.equal(elapsed(s),105*m);
});
test('legacy ongoing timer migrates into selected task without counting already measured time twice',()=>{
 let old={...LEGACY,tasks:[{id:'old',title:'Old',completed:false,createdAt:start}],activeTaskId:'old'};
 old=step(old,'TOGGLE_RUNNING',0);old=step(old,'TICK',3*m);
 const target=restoreWorkspace(serializeWorkspace(old),INITIAL);
 const s=restoreFocusSession(serializeFocusSession(old),target,start+5*m);
 assert.equal(s.remainingMs,20*m);assert.equal(elapsed(s),5*m);assert.equal(s.taskQueue.currentId,'old');
});
test('add, edit, switch, remove during queue preserve previous elapsed focus',()=>{
 let s=step(begin(),'TICK',5*m);
 s=step(s,'ADD_TASK',5*m,{task:task('Third',10,0)});assert.equal(totalTaskFocusMs(s),110*m);
 s=step(s,'UPDATE_TASK_DURATION',5*m,{id:'SQL',focusMinutes:50,restMinutes:5});assert.equal(totalTaskFocusMs(s),100*m);
 s=step(s,'SET_ACTIVE_TASK',6*m,{id:'English'});assert.equal(s.activeTaskId,'English');assert.equal(totalTaskFocusMs(s),99*m);
 s=step(s,'SET_ACTIVE_TASK',7*m,{id:'SQL'});assert.equal(s.remainingMs,44*m);assert.equal(elapsed(s),7*m);
 s=step(s,'DELETE_TASK',7*m,{id:'Third'});assert.equal(totalTaskFocusMs(s),88*m);
 s=step(s,'TOGGLE_TASK',7*m,{id:'SQL'});assert.equal(s.activeTaskId,'English');assert.equal(totalTaskFocusMs(s),44*m);
});
test('reset restores unfinished durations only and preserves history/completion',()=>{
 let s=step(begin(),'TICK',73*m);s=step(s,'RESET',73*m);
 assert.equal(totalTaskFocusMs(s),45*m);assert.equal(s.endsAt,null);assert.equal(s.tasks[0].completed,true);assert.equal(elapsed(s),63*m);
});
test('old task defaults are retained, new durations and backup round trip exactly',()=>{
 const s=initial([{id:'legacy',title:'legacy',createdAt:start,completed:false},task('new',45,0)]);
 assert.deepEqual(durationsForTask(s.tasks[0],s.settings),{focusMinutes:25,restMinutes:5});
 const restored=restoreWorkspace(serializeWorkspace(s),INITIAL);
 assert.deepEqual(restored.tasks,s.tasks);
 const raw=exportBackup({workspace:serializeWorkspace(s),history:serializeFocusSession(s)});
 assert.deepEqual(JSON.parse(parseBackup(raw).saved.workspace).tasks,s.tasks);
});

test('atomic plan completion survives a stale workspace snapshot',()=>{
 const before=initial();
 const later=step(begin(before),'TICK',65*m);
 const s=restoreFocusSession(serializeFocusSession(later),restoreWorkspace(serializeWorkspace(before),INITIAL),start+65*m);
 assert.equal(s.tasks[0].completed,true);
 assert.equal(s.activeTaskId,'English');
 assert.equal(elapsed(s),60*m);
 assert.equal(s.remainingMs,5*m);
});
test('legacy running timer without tasks credits its bounded elapsed focus before stopping',()=>{
 let old={...LEGACY,tasks:[],activeTaskId:null};
 old=step(old,'TOGGLE_RUNNING',0);old=step(old,'TICK',3*m);
 const s=restoreFocusSession(serializeFocusSession(old),restoreWorkspace(serializeWorkspace(old),INITIAL),start+5*m);
 assert.equal(s.endsAt,null);assert.equal(elapsed(s),5*m);assert.equal(totalTaskFocusMs(s),0);
});
