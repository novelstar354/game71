function readStoredUser(){
  try {
    const raw = localStorage.getItem("cm_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem("cm_user");
    return null;
  }
}

export const state = {
  token: localStorage.getItem("cm_token"),
  user: readStoredUser(),
  room: null,
  profile: null
};

export function setSession(token,user){
  state.token=token;
  state.user=user;
  localStorage.setItem("cm_token",token);
  localStorage.setItem("cm_user",JSON.stringify(user));
}

export function clearSession(){
  state.token=null;
  state.user=null;
  localStorage.removeItem("cm_token");
  localStorage.removeItem("cm_user");
}
