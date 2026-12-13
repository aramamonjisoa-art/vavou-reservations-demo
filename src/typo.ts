/**
 * Typographie Vavou : titres en serif « Quiche Bold » (remplacé par Fraunces, la plus proche disponible)
 * et tout le reste en Poppins. Le manuscrit (Caveat) reste pour les petits mots posés sur les cartes.
 * Ce bloc est injecté en dernier : il l'emporte sur les réglages d'origine (polices condensées).
 */
export const TYPO = `
.ht-root,.vb-root{--ht-display:"Poppins",system-ui,-apple-system,"Segoe UI",sans-serif;--ht-cond:"Fraunces","Quiche Bold",Georgia,serif;--ht-serif:"Fraunces","Quiche Bold",Georgia,serif;--ht-hand:"Playpen Sans","Segoe Print","Comic Sans MS",cursive}
.ht-root,.vb-root{font-family:var(--ht-display)}
.ht-root :where(button,input,textarea,select),.vb-root :where(button,input,textarea,select){font-family:inherit}

/* titres : serif, casse normale */
.ht-root .ht-team-m i,.ht-root .ht-h1,.ht-root .ht-collage-h,.ht-root .ht-mask-h,.ht-root .ht-shop-h,.ht-root .ht-prod-name,.ht-root .ht-foot-h,.ht-root .ht-pre-word,.ht-root .ht-card-t,.ht-root .ht-ticket-big,.ht-root .ht-prod-price,.ht-root .ht-word,.ht-root .ht-badge-word,.ht-root .ht-seal b,.ht-root .ht-mq-i,
.vb-root .vb-h,.vb-root .vb-card-p,.vb-root .vb-sum .tot,.vb-root .vb-bar-info b,.vb-root .vb-av,.vb-root .vb-count,.vb-root .vb-card-t,.vb-root .vb-group-h,.vb-root .vb-coif b,.vb-root .vb-cal-head b,.vb-root .vb-slots-h,.vb-root .vb-rcard-when,.vb-root .vb-empty-h,.vb-root .vb-stamp,.vb-root .vb-conf-t,.vb-root .vb-total,.vb-root .vb-price{
  font-family:var(--ht-serif);font-weight:800;font-stretch:100%;text-transform:uppercase;font-variation-settings:"opsz" 144,"SOFT" 100,"WONK" 1;letter-spacing:-.012em}
.ht-root .ht-badge-word{letter-spacing:.02em}

/* échelle des grands titres : le serif est bien plus large que l'ancien condensé */
.ht-root .ht-h1{font-size:clamp(48px,12.5cqw,190px);line-height:.92;text-shadow:0 .03em 0 #1C1A18}
.ht-root .ht-pre-word{font-size:clamp(26px,3.6cqw,52px);line-height:1.05}
.ht-root .ht-collage-h{font-size:clamp(34px,4.3cqw,64px);line-height:1;text-shadow:0 .035em 0 #3F513B}
.ht-root .ht-mask-h{font-size:clamp(40px,6.4cqw,100px);line-height:1}
.ht-root .ht-shop-h{font-size:clamp(40px,6.4cqw,100px);line-height:1}
.ht-root .ht-foot-h{font-size:clamp(26px,3cqw,46px);line-height:1.05;max-width:18ch}
.ht-root .ht-prod-name{font-size:clamp(20px,1.9cqw,28px);line-height:1.05}
.ht-root .ht-prod-price{font-size:clamp(24px,2.2cqw,30px)}
.ht-root .ht-card-t{font-size:clamp(16px,1.85cqw,27px);line-height:1.2;font-weight:700}
@container ht (min-width:721px){.ht-root .ht-i-card{width:42%;left:49%}.ht-root .ht-i-seal{left:89%;top:-2%}}
.ht-root .ht-ticket-big{font-size:clamp(20px,2.1cqw,32px);line-height:1.05}
.ht-root .ht-word{font-size:clamp(90px,23cqw,380px);line-height:.9;letter-spacing:-.03em}
.ht-root .ht-seal{font-size:clamp(12px,1.05cqw,15px);font-weight:700}
.ht-root .ht-seal span{font-family:var(--ht-display);font-weight:700;letter-spacing:.06em;color:var(--ht-ink)}
.ht-root .ht-seal b{font-size:3em;font-weight:800;line-height:.95;margin:.04em 0 .06em}
.vb-root .vb-h{font-size:clamp(32px,5.4vw,68px);line-height:.98;letter-spacing:-.015em}
.vb-root .vb-card-t{font-size:20px;line-height:1.1}
.vb-root .vb-card-p,.vb-root .vb-sum .tot{font-size:24px}
.vb-root .vb-bar-info b{font-size:22px}
.vb-root .vb-av{font-size:26px}
.vb-root .vb-group-h{font-size:22px}
.vb-root .vb-coif b{font-size:19px}
.vb-root .vb-cal-head b{font-size:19px}
.vb-root .vb-slots-h{font-size:26px;line-height:1.1}
.vb-root .vb-rcard-when{font-size:19px;line-height:1.15}
.vb-root .vb-empty-h{font-size:clamp(28px,3.2vw,38px);line-height:1.05}

/* petits libellés : Poppins en capitales espacées */
.ht-root .ht-label,.ht-root .ht-card-k,.ht-root .ht-ticket-k,.ht-root .ht-kicker,.ht-root .ht-cue,.ht-root .ht-fine-who,.ht-root .ht-polaroid figcaption small{font-stretch:100%;font-weight:600}
.ht-root .ht-btn,.ht-root .ht-nav-links button,.ht-root .ht-bag,.ht-root .ht-team-m b,.ht-root .ht-prem,
.vb-root .ht-btn,.vb-root .vb-links a,.vb-root .vb-field label,.vb-root .vb-table th,.vb-root .vb-new,.vb-root .vb-dow,.vb-root .vb-recap dt{font-stretch:100%;font-weight:600;letter-spacing:.04em}
.ht-root .ht-btn,.vb-root .ht-btn{font-weight:700;font-size:14px}
.ht-root .ht-btn-sm{font-size:14px}
.ht-root .ht-nav-links button{font-size:14px;padding:8px 14px}
.ht-root .ht-bag{font-size:14px}
.vb-root .vb-links a{font-size:14px}
.vb-root .vb-field label{font-size:13px}
.vb-root .vb-table th{font-size:12px}
.ht-root,.vb-root{font-weight:500}

@container ht (max-width:720px){
.ht-root .ht-h1{font-size:17cqw;line-height:.95}
.ht-root .ht-collage-h{font-size:13.5cqw;line-height:1}
.ht-root .ht-mask-h{font-size:16cqw;line-height:.95}
.ht-root .ht-shop-h{font-size:14cqw;line-height:1}
.ht-root .ht-word{font-size:25cqw}
.ht-root .ht-card-t{font-size:5.4cqw;line-height:1.15}
.ht-root .ht-foot-h{font-size:9cqw;max-width:none}
}

.ht-root .ht-i-head{width:44%}
.ht-root .ht-fine-q{font-size:clamp(20px,2.4cqw,38px);line-height:1.2;max-width:24ch}
.ht-root .ht-card-sign{font-size:clamp(17px,1.7cqw,25px)}
.ht-root .ht-note-h{font-size:clamp(22px,2.1cqw,32px)}
.ht-root .ht-note ul{font-size:clamp(15px,1.35cqw,20px);line-height:1.35}
.ht-root .ht-polaroid figcaption{font-size:clamp(15px,1.5cqw,22px)}
.ht-root .ht-ticket-s{font-size:15px}
.ht-root .ht-hint{font-size:clamp(15px,1.4cqw,20px)}
.vb-root .vb-hand,.vb-root [class*="hand"]{letter-spacing:0}
@container ht (max-width:720px){
.ht-root .ht-h1{font-size:15cqw}
.ht-root .ht-collage-h{font-size:12cqw}
.ht-root .ht-mask-h{font-size:14cqw}
.ht-root .ht-shop-h{font-size:12.5cqw}
.ht-root .ht-card-t{font-size:4.8cqw}
.ht-root .ht-fine-q{font-size:7cqw}
.ht-root .ht-note ul{font-size:19px}
.ht-root .ht-foot-h{font-size:7.6cqw}
}

/* barre de navigation : logo à gauche, panier à droite, menu exactement au centre de la page */
@container ht (min-width:721px){
.ht-root .ht-nav-in{display:grid;grid-template-columns:1fr auto 1fr}
.ht-root .ht-nav-in>:first-child{justify-self:start}
.ht-root .ht-nav-in>:last-child{justify-self:end}
}
`
