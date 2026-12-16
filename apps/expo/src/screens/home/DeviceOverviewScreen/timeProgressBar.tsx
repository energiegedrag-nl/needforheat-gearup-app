import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, useTheme } from "@rneui/themed";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

interface TimeProgressBarProps {
  progress: string;
  onTimePassedByMinute: () => void;
  notificationSent: boolean;
}

const TimeProgressBar: React.FC<TimeProgressBarProps> = ({ progress, onTimePassedByMinute, notificationSent }) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [elapsedTime, totalTime] = progress.split("/").map(Number);
  const [remainingTime, setRemainingTime] = useState(elapsedTime);
  const [tooLate, setTooLate] = useState(false);
  const [superLate, setSuperLate] = useState(false);

  useEffect(() => {
    setRemainingTime(elapsedTime);

    if (remainingTime === totalTime && remainingTime === 0 && totalTime === 0) setTooLate(true);
    else setTooLate(false);

    if (notificationSent) setSuperLate(true);
    else setSuperLate(false);

    const intervalId = setInterval(() => {
      if (remainingTime === totalTime && remainingTime === 0 && totalTime === 0) {
        setTooLate(true);
      } else {
        setTooLate(false);
      }
      onTimePassedByMinute();
    }, 30000);

    return () => clearInterval(intervalId);
  }, [progress, notificationSent, onTimePassedByMinute]);

  let progressPercentage = (remainingTime / totalTime) * 100;
  if (remainingTime === totalTime && remainingTime === 0 && totalTime === 0) progressPercentage = 100;

  const countingDown = !superLate && !tooLate && remainingTime > 0;

  //formattime hours and minutes
  const formatTime = (time: number) => {
    if (time >= 60) {
      const hours = Math.floor(time / 60);
      const minutes = time % 60;
      return minutes === 0
        ? hours + t("screens.device_overview.device_list.hours")
        : hours + t("screens.device_overview.device_list.hours") + " " + minutes + "m";
    } else {
      return time + "m";
    }
  };

  //dynamic time fontsize
  const getFontSize = (time: number) => {
    if (time > 59) {
      return 8;
    } else {
      return 10;
    }
  };

  return (
    <View style={styles.container}>
      <Svg width="50%" height="50%" viewBox="0 0 42 42">
        <Circle cx="21" cy="21" r="15.91549430918954" strokeWidth="4" stroke={theme.colors.surfaceAlt} fill="none" />
        <Circle
          cx="21"
          cy="21"
          r="15.91549430918954"
          strokeWidth="4"
          stroke={superLate ? theme.colors.error : tooLate ? theme.colors.warning : theme.colors.success}
          strokeDasharray={`${progressPercentage}, 100`}
          strokeLinecap="round"
          fill="none"
          transform="rotate(-90, 21, 21)"
        />
      </Svg>
      {/* A countdown: one small word ("over" / "in") above the time, so it does not read as time since the last
          upload (TODO #countdown, variant A). Now, Late and Offline stay without it. */}
      <View style={styles.progressText}>
        {countingDown && (
          <Text style={{ ...styles.countdownWord, color: theme.colors.grey1 }}>
            {t("screens.device_overview.device_list.countdown_word")}
          </Text>
        )}
        <Text style={{ textAlign: "center", fontSize: getFontSize(remainingTime), color: theme.colors.grey1 }}>
          {superLate
            ? t("screens.device_overview.device_list.super_late")
            : tooLate
            ? t("screens.device_overview.device_list.late")
            : remainingTime === 0
            ? t("screens.device_overview.device_list.updating_now")
            : formatTime(remainingTime)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    width: 100,
    height: 100,
    position: "absolute",
    right: -45,
    top: -30,
  },
  progressText: {
    position: "absolute",
    alignItems: "center",
    zIndex: 2,
  },
  countdownWord: {
    fontSize: 7,
    lineHeight: 8,
    textAlign: "center",
  },
});

export default TimeProgressBar;
