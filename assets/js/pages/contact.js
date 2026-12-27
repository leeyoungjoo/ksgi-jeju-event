KJ.$('#copyAddr').onclick = async () => {
  try { await navigator.clipboard.writeText(KJ.C.address); KJ.toast('주소를 복사했습니다.'); }
  catch (e) { KJ.toast('복사하지 못했습니다. 주소를 길게 눌러 복사해 주세요.'); }
};
