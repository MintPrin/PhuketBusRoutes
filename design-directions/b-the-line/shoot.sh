#!/bin/sh
# Re-shoot every state. Usage: sh shoot.sh   (prints JS errors and ?check=1 failures)
cd "$(dirname "$0")"
S="node ../shared/shot.mjs"
s() { name=$1; url=$2; shift 2; $S "$url&check=1" "shots/$name.png" "$@" | grep -o '"errors":.*' | sed "s/^/$name /"; }
s home-phone-empty "home.html?now=14:10"
s home-phone-patong "home.html?to=patong&now=14:10"
s home-360-patong "home.html?to=patong&now=14:10" --width 360 --height 740
s home-phone-kata "home.html?to=kata&now=14:10"
s home-phone-oldtown "home.html?to=oldtown&now=14:10" --full
s home-phone-after-last "home.html?to=patong&now=23:50"
s home-phone-before-first "home.html?to=patong&now=05:30"
s home-phone-th "home.html?to=patong&now=14:10&lang=th"
s home-phone-ru "home.html?to=patong&now=14:10&lang=ru"
s home-phone-th-empty "home.html?now=14:10&lang=th"
s home-phone-ru-empty "home.html?now=14:10&lang=ru" --width 360 --height 740
s home-phone-static "home.html?static=1"
s home-phone-static-full "home.html?static=1" --full
s home-phone-reduced "home.html?to=patong&now=14:10" --reduced
s home-phone-toairport "home.html?to=patong&dir=to&now=14:10" --full
s home-phone-fromtown "home.html?to=patong&dir=town&now=14:10" --full
s home-desktop "home.html?to=patong&now=14:10" --width 1280 --height 800
s home-desktop-empty "home.html?now=14:10" --width 1280 --height 800
s home-phone-full "home.html?to=patong&now=14:10" --full
s home-desktop-full "home.html?to=patong&now=14:10" --width 1280 --height 800 --full
s route-phone-midday "route.html?now=14:10"
s route-phone-midnight "route.html?now=00:05"
s route-phone-full "route.html?now=14:10&stop=Karon+Circle" --full
s route-phone-th "route.html?now=14:10&lang=th"
s route-phone-inbound "route.html?now=14:10&dir=inbound&stop=Bangla+Police+Box+Patong" --full
s route-phone-static "route.html?static=1" --full
s route-desktop "route.html?now=14:10&stop=Kata+Night+Plaza" --width 1280 --height 800
s route-desktop-full "route.html?now=00:05" --width 1280 --height 800 --full
s route-360-ru "route.html?now=14:10&lang=ru&stop=Baan+Khian" --width 360 --height 740 --full
s home-desktop-static-full "home.html?static=1" --width 1280 --height 800 --full
s route-desktop-static "route.html?static=1" --width 1280 --height 800 --full
s home-phone-rawai-midnight "home.html?to=rawai&now=00:05"
s route-phone-midnight-rawai "route.html?now=00:05&stop=Rawai+Beach" --full
s home-360-th "home.html?to=patong&now=14:10&lang=th" --width 360 --height 740
s home-phone-late-8411 "home.html?now=22:10" --full
s home-phone-town-2230 "home.html?to=town&now=22:10"
s home-phone-oldtown-evening "home.html?to=oldtown&now=18:10" --full
s route-phone-untimed "route.html?now=00:05&stop=Big+C+Kamala"
