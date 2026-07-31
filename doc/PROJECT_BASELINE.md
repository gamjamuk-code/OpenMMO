# 작은모험 프로젝트 기준선

기준일: 2026-07-30  
기준 커밋: `25b222b16be169146f8ffc8da9758d4a46cb88eb`

이 문서는 `Julian-adv/OpenMMO`를 기반으로 작은모험의 개발을 시작할 때 확인한
저장소, 빌드 환경, 에셋 및 라이선스 상태를 기록한다.

## 저장소

- 사용자 포크: `https://github.com/gamjamuk-code/OpenMMO`
- `origin`: 사용자 포크
- `upstream`: `https://github.com/Julian-adv/OpenMMO.git`
- 기본 브랜치: `master`
- 로컬 체크아웃은 기본 브랜치 최신 커밋만 포함하는 shallow clone이다.
- 기준 조사 시 작업 트리는 깨끗하며 `master`와 `origin/master`가 일치했다.

## 코드 구조

| 경로 | 역할 |
|---|---|
| `client/` | Svelte, Three.js/Threlte, WebGPU 기반 브라우저 클라이언트 |
| `game-core/` | 네트워크와 UI에서 분리된 작은모험 게임 규칙 |
| `server/` | Rust 권위 서버, 게임 상태, WebSocket 및 REST API |
| `shared/` | 프로토콜, 공용 타입, 경로 탐색, 월드 생성, 브라우저용 WASM |
| `agent-client/` | Rust 기반 NPC 및 LLM 에이전트 클라이언트 |
| `terrain/` | 서버와 에이전트가 공유하는 지형 입출력 및 샘플링 |
| `data-src/` | 게임 데이터 원본 |
| `data/` | 빌드 과정에서 생성되거나 런타임에 사용하는 데이터 |
| `assets/` | Blender 제작 원본 |
| `tools/` | 데이터 변환, 에셋 처리, 지형 생성 및 배포 도구 |
| `doc/` | 설계, 운영 및 에셋 출처 문서 |

Cargo workspace 멤버는 다음 여섯 개다.

- `agent-client`
- `game-core`
- `server`
- `shared`
- `terrain`
- `tools/terrain-gen`

## 로컬 도구 상태

| 도구 | 상태 |
|---|---|
| Node.js | `v24.15.0` |
| npm | `11.12.1`, PowerShell에서는 `npm.cmd` 사용 필요 |
| Git LFS | `3.7.1` |
| Rust | `1.97.1`, `rust-toolchain.toml`로 고정 |
| Cargo | `1.97.1` |
| `wasm32-unknown-unknown` | 설치됨 |
| `wasm-pack` | `0.15.0` |
| MSVC | Visual Studio 2022 C++ workload, MSVC `14.44.35207` |
| Windows SDK | `10.0.26100.0` |
| 프런트엔드 의존성 | `npm ci` 완료 |

CI는 Node 22를 사용한다. 로컬 Node 24는 현재 lockfile의 engine 조건을
충족한다. `wasm-pack` 버전은 이 문서의 개발 기준으로 `0.15.0`을 사용한다.

## 검증 결과

2일차 환경 구성 후 다음 Rust 기준선이 통과했다.

```powershell
cargo check --workspace --locked
Push-Location shared
wasm-pack build --locked --target web --out-dir ../client/src/lib/wasm
Pop-Location
```

프런트엔드 의존성 설치와 lint가 통과했다. WASM 생성 전 `npm.cmd run check`는
WASM 모듈 부재로 10개 오류를 냈고, `npm.cmd run build:wasm` 성공 후 재검증
대상으로 전환됐다.

공식 CI의 클라이언트 검증 순서는 다음과 같다.

```powershell
npm ci
npm run build:wasm
npm test
npm run check
npm run lint
npm run format:check
```

Windows와 Unix에서 동일하게 동작하도록 WASM 출력 삭제를
`tools/clean-wasm.mjs`가 담당한다.

## Git LFS와 에셋

Git LFS 대상은 168개, 선언 용량은 1,013,219,737바이트다. 현재 168개 모두
실제 바이너리가 아니라 LFS 포인터다.

| 분류 | 개수 | 대략적 용량 |
|---|---:|---:|
| Blender 원본 | 5 | 266MB |
| BGM | 50 | 214MB |
| 캐릭터 | 14 | 165MB |
| 몬스터 | 5 | 10MB |
| 기타 모델 | 45 | 91MB |
| 텍스처 | 49 | 266MB |

원본 저장소의 LFS 예산 초과로 현재 바이너리를 내려받을 수 없다.

- Rust 컴파일과 대부분의 정적 검사는 LFS 없이 수행할 수 있다.
- 데이터 생성 도구 일부는 커밋된 JSON 결과를 재사용한다.
- Vite 번들은 포인터 파일을 정적 자산으로 복사해 성공처럼 보일 수 있다.
- 실제 게임 실행에서는 모델과 음악 로딩이 실패하므로 정상 플레이가 불가능하다.

따라서 LFS 복구를 빌드 전제조건으로 두지 않는다. 작은모험은 라이선스가 확인된
최소 에셋팩과 누락 에셋 플레이스홀더를 별도로 구축한다.

## 라이선스 기준선

코드는 PolyForm Noncommercial 1.0.0이다. 비상업적인 개인 연구, 실험 및 취미
목적의 사용, 변경과 배포는 허용되지만 예상되는 상업적 적용이 없어야 한다.
상업화, 유료 배포 또는 사업 목적 사용 전에 원 권리자와 별도 계약이 필요하다.

배포 시 라이선스 조건과 Required Notice를 보존해야 한다.

에셋은 코드와 별개로 출처와 사용권을 검증해야 한다. 현재 문서에는 다음 위험이 있다.

- 일부 캐릭터와 몬스터의 생성 서비스, 요금제 및 생성일 증빙 부족
- 일부 Sketchfab 및 기타 외부 모델의 정확한 라이선스 기록 부족
- 전투 효과음 등 출처가 기록되지 않은 파일
- 생성형 BGM의 당시 구독 조건 확인 필요
- PowerShell 기본 인코딩에서 한글 문서가 깨져 보이는 문제

에셋은 `approved`, `prototype-only`, `blocked`로 분류하고 `approved`만 배포
빌드에 포함한다.

## 남은 개발 블로커

1. LFS 없이도 실행 가능한 플레이스홀더 에셋 정책 확정
2. npm이 보고한 high severity 취약점 12건의 영향 분석
3. 출처와 라이선스가 불명확한 런타임 에셋 교체

## 권장 기준선 명령

```powershell
rustc -Vv
cargo -V
wasm-pack --version
cargo fmt --all --check
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo test --workspace --locked

Set-Location client
npm.cmd ci
npm.cmd run build:wasm
npm.cmd test
npm.cmd run check
npm.cmd run lint
npm.cmd run format:check
```

지형 전체 베이크와 프로덕션 서버 실행은 일상적인 기준선 검증에서 제외한다.
