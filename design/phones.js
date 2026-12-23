// Two equal phones: the normal movement and the chosen one.
function miniPhone(i){
 const grid=[1,2,3,4,5].map(k=>'<span class="tile" style="left:'+(10+k%3*29.5)+'%;top:'+(k<3?58:75)+'%"></span>').join('');
 return '<span class="mini'+(i?' chosen':'')+'"><span class="screen"><span class="wall"></span><span class="miniLauncher">'+grid+
 '</span><span class="appWindow"><i></i><i></i><i></i><i></i></span><span class="appIcon"></span></span><span id="compare'+i+'">'+(i?'선택':'기본')+'</span></span>';
}
