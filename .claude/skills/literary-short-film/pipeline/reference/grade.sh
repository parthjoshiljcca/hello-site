#!/bin/bash
cd "$(dirname "$0")/movie"
for i in $(seq -w 1 26); do
  n=$((10#$i)); src=raw/scene_$i.mp4
  wh=$(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 $src)
  case $wh in
    1280,720) DL="delogo=x=1146:y=652:w=114:h=46";;
    1280,704) DL="delogo=x=1146:y=636:w=114:h=46";;
    1248,704) DL="delogo=x=1114:y=636:w=114:h=46";;
    1152,768) DL="delogo=x=1029:y=706:w=106:h=44";;
  esac
  case $i in 03|04|06|07|08|09) SS=0.5;; *) SS=0.12;; esac
  END=9.96
  if   [ $n -le 5 ];  then G="eq=saturation=0.86:contrast=0.94,colorbalance=rm=0.025:gm=0.008:bm=-0.025:rh=-0.01,curves=all='0/0.045 0.5/0.5 1/0.95'"
  elif [ $n -le 11 ]; then G="eq=saturation=0.80:contrast=0.93,colorbalance=rm=0.012:bm=-0.012:rh=-0.02:bh=0.01,curves=all='0/0.05 0.5/0.5 1/0.94'"
  elif [ $n -le 13 ]; then G="eq=saturation=0.74:contrast=0.92,colorbalance=rm=0.0:rh=-0.025:bh=0.012,curves=all='0/0.055 0.5/0.49 1/0.93'"
  else G="eq=saturation=0.66:contrast=0.90,colorbalance=rh=-0.03:bh=0.015:rs=-0.01,curves=all='0/0.06 0.5/0.49 1/0.915'"; fi
  ffmpeg -v error -y -ss $SS -to $END -i $src -an -vf "$DL,scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,$G,noise=alls=5:allf=t,fps=24,format=yuv420p,setsar=1" -c:v libx264 -preset medium -crf 16 graded/g_$i.mp4
  echo done $i
done
