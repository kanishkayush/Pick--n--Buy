async function postJSON(url, data){
  const res = await fetch(url, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify(data)
  });
  let payload = null; try{ payload = await res.json(); }catch(e){}
  if(!res.ok) throw new Error((payload && payload.error) || 'Request failed');
  return payload;
}

window.addEventListener('DOMContentLoaded', ()=>{
  const signupForm = document.getElementById('signupForm');
  if(signupForm){
    signupForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const fd = new FormData(signupForm);
      try{
        await postJSON('/api/auth/signup', Object.fromEntries(fd.entries()));
        location.href='/index.html';
      }catch(err){ alert(err.message); }
    });
  }

  const loginForm = document.getElementById('loginForm');
  if(loginForm){
    loginForm.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const fd = new FormData(loginForm);
      try{
        await postJSON('/api/auth/login', Object.fromEntries(fd.entries()));
        location.href='/index.html';
      }catch(err){ alert(err.message); }
    });
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if(logoutBtn){
    logoutBtn.addEventListener('click', async ()=>{
      try{ await postJSON('/api/auth/logout',{}); location.reload(); }
      catch(e){ alert('Failed to logout'); }
    });
  }
});
