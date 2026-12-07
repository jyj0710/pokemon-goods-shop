import { useState } from 'react'
import { supabase } from '../supabase'

export default function AuthModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      setBusy(false)
      if (error) return setErr(error.message === 'Invalid login credentials' ? '이메일 또는 비밀번호가 올바르지 않아요' : error.message)
      onDone('어서오세요, 트레이너님!')
      onClose()
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: nickname || undefined }, emailRedirectTo: window.location.origin },
      })
      setBusy(false)
      if (error) return setErr(error.message)
      if (data.session) {
        onDone('가입 완료! 환영해요')
        onClose()
      } else {
        setErr(null)
        setMode('login')
        onDone('인증 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인하세요')
      }
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal auth" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <button className="close" onClick={onClose} aria-label="닫기">
          ×
        </button>
        <img src="/pokeball.svg" alt="" width={44} height={44} />
        <h2>{mode === 'login' ? '로그인' : '트레이너 등록'}</h2>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <label>
              닉네임
              <input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="태초마을 지우" />
            </label>
          )}
          <label>
            이메일
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label>
            비밀번호
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
          {err && <p className="error">{err}</p>}
          <button className="btn full" disabled={busy}>
            {busy ? '처리 중…' : mode === 'login' ? '로그인' : '가입하기'}
          </button>
        </form>
        <button className="link" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? '아직 계정이 없나요? 회원가입' : '이미 계정이 있어요. 로그인'}
        </button>
      </div>
    </div>
  )
}
