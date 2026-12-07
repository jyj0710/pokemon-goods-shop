export default function SetupNotice({ configured, onRetry }: { configured: boolean; onRetry: () => void }) {
  return (
    <main className="container setup">
      <div className="setup-card">
        <img src="/pokeball.svg" alt="" width={56} height={56} />
        <h1>상점 준비 중이에요</h1>
        {configured ? (
          <>
            <p>
              Supabase 데이터베이스에 아직 테이블이 없습니다. 저장소의 <code>supabase/migrations</code> 폴더에 있는 SQL 두 개를 순서대로
              Supabase SQL Editor에서 실행하면 바로 문을 엽니다.
            </p>
            <button className="btn" onClick={onRetry}>
              다시 확인
            </button>
          </>
        ) : (
          <p>
            <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> 환경변수가 설정되지 않았습니다.
          </p>
        )}
      </div>
    </main>
  )
}
