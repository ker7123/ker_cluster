> Historical notes from the original 0.3.0 project. For current candidate behavior and limits, see the root README and release/VERIFICATION.md. Do not use this file as current installation instructions.

# ker-cluster: 커스텀 계기판 앱 본체 (0.3.0, 2026-12-09)

ker7123의 계기판 디자인(컴포트)을 차 계기판 전체(cluster-render `panel`, 1920x720)에 그리는 Store 도구.
부팅 때 자동으로 시작하는 서비스이고, Store에서 **Custom cluster (ker7123)** 하나만 설치하면 된다
(cluster-render 0.9.4는 Store가 같이 깐다). 지우면 순정 계기판으로 돌아간다.

## 주행모드 (0.3.0)

| 모드 | 판 | 띠 | 색 | 그 밖 |
|---|---|---|---|---|
| COMFORT | 속도 | RPM | 블루 | |
| ECO PRO | 속도 | 연비(신호 미확인 → 0) | 시안 | 왼쪽 보너스 거리 틀 |
| SPORT | RPM (레드존 6.5/7.0k) | 속도 | 레드 | 왼쪽 마력·토크 틀 |
| SPORT+ | RPM | 속도 | 레드 | 패널 레드톤, 시프트 라이트(4000–6800 rpm, 10칸, 끝에서 깜빡임) |

전환(디자인과 같은 600 ms): fill·바늘이 0으로 내려갔다 새 역할 값으로 다시 차오름, 띠가 판 아래로 104px 들어갔다 새 색으로 나옴,
바뀌는 숫자 세트는 판=왼쪽·띠=오른쪽으로 밀리며 사라졌다 돌아옴, 모드 그림(패널 빛·배경·왼쪽 영역 틀)은 겹쳐 바뀜, 모드 이름 페이드.
모드 그림(바탕·판 patch·띠, 약 2.4 MB)은 모드가 바뀔 때 보내고 전 모드 것은 지움 → 신호가 온 뒤 약 0.7초 기다렸다 전환 시작.
렌더러 한도: 에셋 16개 중 전환 중 16개(꽉 참), 픽셀 메모리 최대 약 10.4 MB.

모드 신호(FES.statusFESDriveDynamics)가 이름으로 오면 그대로, 숫자로 오면 `cluster.js`의 `MODE_NUM`에 번호→모드를 채워야 함(주행 기록 후).
아직 없음: 판 숫자 확대, 에코 기어 자리의 평균 연비, 왼쪽 영역 값(연비·보너스·마력·토크 신호 미확인).

## 켜기/끄기 (0.2.0)

센터 화면 앱 **Custom cluster**(`app/ker_cluster_toggle`, Store에서 설치하면 ker-cluster 0.2.0도 같이 설치됨):
한 페이지에 상태 두 줄(켜짐/꺼짐, 버전·속도·RPM 신호가 들어오는지)과 버튼 하나.
끄면 우리 레이어를 모두 숨기고, 약 3초 뒤 cluster-render가 계기판을 순정에 돌려준다. 선택은 `/var/opt/ker-cluster/enabled`에 남아 재부팅해도 유지.
서비스와는 `/dev/shm/ker-cluster/ctl.sock`(그룹 tm_oap_app)으로 대화. 구조는 Drive log → USB 앱과 같음.
carplay-map의 AA 지도는 별도 도구라 끄기와 상관없이 그대로 (지도까지 끄려면 Map on cluster 앱).

## 들어 있는 것

| 위치 | 내용 |
|---|---|
| `native/ker-cluster/` | 차에 깔리는 도구: `cluster.js`(서비스), `gauges.js`(레이어·셰이더, PC 미리보기와 같은 코드), `signals.js`(SOME/IP 듣기), `layout.json`, 그림 파일 |
| `design/cluster/` | 디자인 원본(cluster_handoff_v4 + v5 지도 창). `fx.js`에 v5 창 추가 |
| `tools/cluster-build/` | 디자인 → 차 그림으로 바꾸는 빌드 도구, PC 미리보기, 가짜 cluster-render(검사용) |
| `preview/ker-cluster-preview.html` | PC 미리보기 (Chrome/Edge로 열기, 가짜 값) |

## 레이어 (아래 → 위)

| class / z | 레이어 | 무엇 |
|---|---|---|
| ambient 0 | 지도 창 바닥 | 지도가 없을 때 보이는 어두운 유리 (셰이더) |
| content 0 | (carplay-map) | AA 지도 영상. 우리 앱이 아님. 창 칸 550,214 506x304 |
| content 10 | 바탕 | 움직이지 않는 디자인 전체, etc2rgba 1장. 지도 창은 구멍(모서리가 지도 위를 덮음) |
| content 20 | RPM 띠 | fill·라벨 글로우·바늘 + 그 위에 있어야 할 정지 그림(patch) |
| content 30 | 속도 판 | 해칭 하이라이트·fill·눈금 검정·라벨 글로우·바늘 + patch |
| content 40 | 온도·연료 막대 | fill + patch |
| content 50 | 글자 | 속도·기어·주행모드 (cluster-render 텍스트 레이어, Saira Expanded Black 글리프) |

- 순정 경고등은 계기판이 직접 맨 위에 그린다(테마로 못 가림).
- 움직이는 부품 하나 = uniform 하나(바늘 y). 값이 오면 "지금 위치 → 새 값" 애니메이션 한 줄만 보내고, 사이의 움직임은 렌더러가 그린다 (게이지당 최대 초당 15번).
- 시작할 때 한 번 보내는 그림 약 4 MB(저장 파일은 약 2 MB), 렌더러 픽셀 메모리 약 5.9 MB (한도 16 MB를 지도와 나눠 씀), 셰이더 5개.

## 구현 판정 (디자인 요소별)

| 요소 | 판정 | 비고 |
|---|---|---|
| 정지 디자인 전체(유리·빛·그림자·해칭·반사) | 기본 지원 | 미리 구운 etc2rgba 그림 |
| v5 지도 창(사선 모서리·그림자·테두리) | 기본 지원 | 바탕 그림의 구멍 + 지도는 아래 레이어 |
| fill 그라데이션(0쪽 진함 → 반투명 → 바늘 아래 핫스팟) | 앱 코드로 가능 (구현) | 셰이더, uniform 1개 |
| 바늘(사선 따라 이동, 글로우) | 앱 코드로 가능 (구현) | 스프라이트, 렌더러 애니메이션 |
| 판 눈금 fill 지나간 쪽 검정 | 앱 코드로 가능 (구현) | |
| 라벨 글로우(바늘 근처만) | 앱 코드로 가능 (구현) | screen 대신 더하기 합성(거의 같음) |
| 해칭 하이라이트(바늘 ±55px) | 앱 코드로 가능 (구현) | |
| 띠 바늘이 판 아래로 숨음 | 앱 코드로 가능 (구현) | 가림 마스크 |
| 판 숫자 확대(×1.2)·그림자 멀어짐 | 앱 코드로 가능 (**아직 안 함**) | 셰이더로 라벨별 확대 필요, 다음 단계 |
| 하단 반사 속의 fill | 앱 코드로 가능 (**아직 안 함**) | 지금 반사는 정지 그림만 |
| 바늘 screen 합성 | 근사 | 일반 합성으로 그림 |
| 모드별 색·전환 연출, SPORT+ 시프트 라이트 | 앱 코드로 가능 (0.3.0 구현) | 위 '주행모드' |
| 왼쪽 영역 값, ACC, 표시등 대체 | 다음 단계 | 신호 확인 후 (지금은 틀만) |

## 신호 (읽기만, 2026-12-09 주행 기록으로 확인)

| 표시 | 신호 | 해석 | 상태 |
|---|---|---|---|
| 속도 | SpeedAcceleration.vehicleSpeed.speedVehicleCentreOfGravity | ÷64 km/h (1–3단 rpm 비율로 확인, 10 km/h 미만 '정지 근처' 표시와 일치). aliveSpeedVehicle(0–14 카운터)이 0.3.0의 0/5/10 원인 | 확인 |
| RPM | CDS.statusEngineSpeed2.actualValueRPMEngineCrankshaft | ÷4 (공회전 ~700, 최고 6350 기록) | 확인 |
| 엔진 온도 | CDS.statusEngineTemperature.temperatureEngineDrive | −48 °C (냉간 9 °C → 워밍업 95 °C) | 확인 |
| 연료 | KombiIF.statusRangeTankStatus.fluidLevelFuelTank | 리터 ÷ 65 L (21 L, 주행가능 221 km) | 확인 |
| 기어 | Powertrain.dataDisplayGearboxSecure: dummy4 위치(P/R/N/D), dummy1 단수, dummy2 프로그램(S/M) | 순정 계기판이 보여 주는 값. CDS.statusGearIndicator는 변속 권고 표시(ANZEIGE_AUS)라 기어가 아님, VehicleInformation.statusGearboxDrive는 이 차에서 안 옴 | 다음 주행에서 확인 |
| 주행모드 | FES.statusFESVehicleDynamicSwitchHMI.actualValueModeDrivingExperience | ECO_PRO_* → 에코, COMFORT*/ADAPTIVE → 컴포트, SPORT_DYNAMIC/INDIVIDUAL → 스포츠, SPORT_EXPERT → 스포츠+ (추정). statusFESDriveDynamics는 모드별 설정값이라 버튼으로 안 바뀜 | 다음 주행에서 확인 |

받은 값의 생김새는 `/var/opt/ker-cluster/status.txt`(30초마다)와 `log/cluster.log`(신호마다 처음 25가지 값)에 남는다.
**SOME/IP catalog -> USB 1.3.0**을 실행하면 USB의 `mgu-export/cluster-app/`으로 복사된다.

## 차에서 처음 확인할 것

1. Store에서 Custom cluster (ker7123) 설치 → 계기판이 바뀌는지, 경고등이 위에 보이는지
2. 시동 후 바늘이 움직이는지(속도·RPM), 온도·연료 막대, 기어 글자
3. AA 지도가 창 안에 맞게 들어가는지 (carplay-map 0.4.0의 `--rect 550,214,506,304` 그대로)
4. SOME/IP catalog -> USB 1.3.0 실행 → `cluster-app/status.txt` 업로드 (속도 배율, 기어·모드 신호 모양 확인)
5. 이상하면 Store에서 지우면 끝 (설정·파일 남는 것 없음, 로그만 `/var/opt/ker-cluster`)

## 다시 만들기 (디자인을 고쳤을 때, PC)

```sh
cd design/cluster && python3 build.py && cd ../..
NODE_PATH=$(npm root -g) node tools/cluster-build/export_layers.js      # 디자인 → 조각 PNG (Playwright)
python3 tools/cluster-build/pack.py                                      # 조각 → 차 그림(ETC2 압축, 약 4분) + layout.json
python3 tools/cluster-build/build_preview.py                             # preview/ker-cluster-preview.html
node tools/cluster-build/mock_render.js /tmp/m.sock 8 &                   # 가짜 cluster-render로 프로토콜 검사
KER_CLUSTER_CR=<idrive-apps>/native/cluster-render/js KER_CLUSTER_SOCKET=/tmp/m.sock KER_CLUSTER_STATE=/tmp/kc KER_CLUSTER_FAKE=1 node native/ker-cluster/cluster.js
```

ETC2 인코더는 robertnisipeanu/idrive-apps의 `native/cluster-render/tools/etc2_test/etc2_encode.py`(GPL-3.0)를 빌드 때만 쓴다(저장소에 넣지 않음).
그림을 바꾸면 `native/ker-cluster/component.json`과 `mgu-repo.json`의 버전을 올려야 Store가 업데이트한다.
