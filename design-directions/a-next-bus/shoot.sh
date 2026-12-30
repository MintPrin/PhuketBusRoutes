#!/bin/sh
# Re-shoot every required screenshot: sh shoot.sh
cd "$(dirname "$0")"; S="node ../shared/shot.mjs"
$S "home.html?now=14:10" shots/home-phone-midday.png --width 360 --height 740
$S "home.html?now=23:50" shots/home-phone-after-last.png
$S "home.html?now=05:30" shots/home-phone-before-first.png
$S "home.html?now=00:05" shots/home-phone-midnight.png --full
$S "home.html?now=00:05&from=patong" shots/home-phone-midnight-patong.png
$S "home.html?now=14:10&lang=th" shots/home-phone-th.png
$S "home.html?now=14:10&lang=ru" shots/home-phone-ru.png
$S "home.html?static=1" shots/home-phone-static.png
$S "home.html?now=14:10" shots/home-phone-reduced.png --reduced
$S "home.html?now=14:10" shots/home-desktop.png --width 1280 --height 800
$S "home.html?now=14:10" shots/home-phone-full.png --full
$S "home.html?now=14:10" shots/home-desktop-full.png --width 1280 --height 800 --full
$S "home.html?now=22:10" shots/home-phone-doubtful.png --full
$S "home.html?now=14:10&from=oldtown" shots/home-phone-oldtown.png
$S "route.html?now=14:10" shots/route-phone-midday.png
$S "route.html?now=14:10" shots/route-phone-full.png --full
$S "route.html?now=14:10&lang=th" shots/route-phone-th.png
$S "route.html?now=14:10" shots/route-desktop.png --width 1280 --height 800
$S "route.html?static=1&dir=in" shots/route-phone-static-inbound.png --full
$S "route.html?now=07:30&dir=in" shots/route-phone-inbound-katapalm.png
$S "route.html?r=P2&now=22:10" shots/route-p2-doubtful.png --full
$S "route.html?r=P5&now=14:10&lang=th" shots/route-p5-th.png
$S "route.html?now=00:05" shots/route-phone-midnight.png
$S "home.html?now=23:50&lang=th" shots/home-desktop-after-last-th.png --width 1280 --height 800
$S "home.html?now=14:10&fs=200" shots/home-phone-zoom200.png --width 360 --height 8000
$S "route.html?now=14:10&fs=200&lang=ru" shots/route-phone-zoom200-ru.png --width 360 --height 8000
$S "home.html?now=14:10&lang=th" shots/home-360-th.png --width 360 --height 740
$S "home.html?now=14:10&lang=ru" shots/home-360-ru.png --width 360 --height 740
$S "home.html?now=14:10&nofont=1" shots/home-phone-nofont.png
$S "route.html?now=14:10&nofont=1" shots/route-phone-nofont.png --full
$S "home.html?now=14:30&speed=60" shots/home-motion-departure.png --full --wait 1300
