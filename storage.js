const STORAGE_KEY='sds-storyboard-v2';
function loadState(target){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');Object.assign(target,saved)}catch(e){/* reset corrupt local state */}}
function saveState(state){localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}
function progressKey(scenario,stage){return `${scenario}:${stage}`}
function getProgress(scenario,stage){try{return JSON.parse(localStorage.getItem(`${STORAGE_KEY}:progress`)||'{}')[progressKey(scenario,stage)]||{}}catch(e){return {}}}
function setProgress(scenario,stage,value){const key=`${STORAGE_KEY}:progress`;const all=JSON.parse(localStorage.getItem(key)||'{}');all[progressKey(scenario,stage)]=value;localStorage.setItem(key,JSON.stringify(all))}
