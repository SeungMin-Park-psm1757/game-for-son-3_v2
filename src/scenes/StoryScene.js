import { fitBackgroundCover } from '../utils/ImagePresentation.js';
export default class StoryScene extends Phaser.Scene {
    constructor() {
        super('StoryScene');
    }

    init(data) {
        // data.storyData: 배열 오브젝트 [{speaker: '...', portrait: '...', text: '...'}, ...]
        // data.nextScene: 이동할 씬 ('GameScene' or 'IntroScene' 등)
        // data.nextSceneData: 이동할 씬에 전달할 데이터 (region, 챕터 진행상황 등)
        this.storyData = data.storyData || [];
        this.nextScene = data.nextScene || 'IntroScene';
        this.nextSceneData = data.nextSceneData || {};

        this.currentDialogIndex = 0;
        this.ending = false;
    }

    create() {
        const width = this.scale.width;
        const height = this.scale.height;

        // 첫 만남과 보스 대화에서는 돌아갈 낚시터의 풍경을 보여 준다.
        const region = this.nextSceneData.region;
        const backdrop = [null, 'bg_freshwater', 'bg_coast', 'bg_sea', 'bg_treasure_island'][region];
        this.bg = this.add.image(width / 2, height / 2, backdrop || 'harbor');
        fitBackgroundCover(this.bg, width, height);
        this.bg.setTint(0xe1c6a9); // 따뜻한 갈색 톤으로 어둡게

        // 반투명 오버레이 (대화에 집중할 수 있도록)
        this.add.rectangle(0, 0, width, height, 0x101d34, 0.25).setOrigin(0, 0);

        // 대화상자 UI 디자인
        const dialogBoxWidth = width * 0.9;
        const dialogBoxHeight = height * 0.3;
        const dialogBoxX = width / 2;
        const dialogBoxY = height * 0.8;

        const dialogTop = dialogBoxY - dialogBoxHeight / 2;
        this.portraitImage = this.add.image(width / 2, dialogTop - 4, 'char_jeongwoo')
            .setOrigin(0.5, 1).setVisible(false);
        this.dialogBg = this.add.rectangle(dialogBoxX, dialogBoxY, dialogBoxWidth, dialogBoxHeight, 0x102c39, 0.96)
            .setStrokeStyle(4, 0xe2bd78);

        // 발화자 이름 표시 (대화상자 왼쪽 위)
        this.speakerText = this.add.text(dialogBoxX - dialogBoxWidth / 2 + 32, dialogTop + 26, '', {
            fontSize: '32px',
            fontFamily: 'Arial',
            color: '#FFD700',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0, 0);

        // 대화 내용
        this.dialogText = this.add.text(dialogBoxX - dialogBoxWidth / 2 + 32, dialogTop + 90, '', {
            fontSize: '34px',
            fontFamily: 'Arial',
            color: '#FFFFFF',
            wordWrap: { width: dialogBoxWidth - 80 },
            lineSpacing: 10
        }).setOrigin(0, 0);

        // 상단 메뉴 아래에 손가락으로 누를 수 있는 크기로 표시한다.
        const skipBtn = this.add.text(36, 128, '건너뛰기  ›', {
            fontSize: '32px',
            fontFamily: 'Arial',
            color: '#FFFFFF',
            backgroundColor: '#102c39',
            padding: { x: 30, y: 32 },
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0, 0).setInteractive({ useHandCursor: true });

        skipBtn.on('pointerdown', () => {
            // 건너뛰기는 딜레이 없이 즉시 종료
            window.gameManagers.soundManager.playCoin(); // 효과음
            this.endStory();
        });
        skipBtn.on('pointerover', () => skipBtn.setTint(0xaaaaaa));
        skipBtn.on('pointerout', () => skipBtn.clearTint());

        // 클릭 안내 텍스트
        this.nextIndicator = this.add.text(dialogBoxX + dialogBoxWidth / 2 - 20, dialogBoxY + dialogBoxHeight / 2 - 20, '눌러서 다음으로  ▾', {
            fontSize: '28px',
            fontFamily: 'Arial',
            color: '#ffedb7'
        }).setOrigin(1, 1);

        // 애니메이션 통통 튀는 효과
        this.tweens.add({
            targets: this.nextIndicator,
            y: dialogBoxY + dialogBoxHeight / 2 - 10,
            yoyo: true,
            repeat: -1,
            duration: 500
        });

        // 이벤트 시작 시간 기록 (무의식적 클릭 방지용)
        this.sceneStartTime = this.time.now;

        // 씬 클릭 시 다음 대사로 넘어가기
        this.input.on('pointerdown', () => {
            // 씬 시작 후 1초(1000ms) 이내의 클릭은 무시 (무의식적 터치 방지)
            if (this.time.now - this.sceneStartTime < 1000) return;

            // 짧은 연타 방지 디바운싱
            if (this.time.now - (this.lastClick || 0) < 200) return;
            this.lastClick = this.time.now;

            this.advanceDialog();
        });

        // 첫 대사 표시
        this.showCurrentDialog();
    }

    showCurrentDialog() {
        if (this.currentDialogIndex >= this.storyData.length) {
            // 스토리 종료
            this.endStory();
            return;
        }

        const data = this.storyData[this.currentDialogIndex];

        // 텍스트와 초상화 업데이트
        this.speakerText.setText(data.speaker);
        this.dialogText.setText(data.text);

        if (data.portrait && this.textures.exists(data.portrait)) {
            this.portraitImage.setTexture(data.portrait);
            const isFish = data.portrait.startsWith('fish_');
            this.portraitImage.setY(this.dialogBg.getBounds().top - (isFish ? 104 : 4));
            this.portraitImage.setVisible(true);

            // 전체 머리와 지느러미를 포함해 비율을 유지한다.
            this.tweens.killTweensOf(this.portraitImage);
            const targetScale = Math.min(
                this.scale.width * 0.68 / this.portraitImage.width,
                this.scale.height * 0.34 / this.portraitImage.height
            );

            // 등장 애니메이션
            this.portraitImage.setScale(targetScale * 0.88);
            this.tweens.add({
                targets: this.portraitImage,
                scale: targetScale,
                duration: 250,
                ease: 'Sine.easeOut'
            });
        } else {
            this.portraitImage.setVisible(false);
        }

        // 재밌는 연출: 화자에 따라 간단한 효과음 재생 가능
        window.gameManagers.soundManager.playTapping();
    }

    advanceDialog() {
        this.currentDialogIndex++;
        this.showCurrentDialog();
    }

    endStory() {
        if (this.ending) return;
        this.ending = true;
        // 스토리 종료 후 다음 씬으로 전환
        this.input.off('pointerdown'); // 클릭 이벤트 해제

        // 페이드 아웃 후 전환
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            if (this.nextSceneData && this.nextSceneData.isOverlay) {
                this.scene.stop();
                if (window.gameManagers._phaserGame) {
                    window.gameManagers._phaserGame.scene.resume(this.nextScene);
                    if (this.nextSceneData.onClose) {
                        this.nextSceneData.onClose();
                    }
                }
            } else {
                this.scene.start(this.nextScene, this.nextSceneData);
            }
        });
    }
}
