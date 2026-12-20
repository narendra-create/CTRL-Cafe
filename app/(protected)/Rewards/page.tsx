import RewardsClient, {
  RedeemHistoryItem,
} from "@/app/(protected)/Rewards/RewardsClient";
import { toast } from "@/components/ui/toast";
import { getMyRedeemCodes, redeemPoints } from "@/lib/actions/rewardActions";
import {
  getProfileDetails,
} from "@/lib/controllers/profileController";
import { requireAuth } from "@/lib/utils/helperFunctions";
import React from "react";

const Rewards = async () => {
  // --protected-check
  await requireAuth();
  const [result, user] = await Promise.all([
    getMyRedeemCodes(),
    getProfileDetails(),
  ]);
  if (!result.success) {
    toast.add({
      type: "error",
      description: result.message!,
    });
    return;
  }
  const data: RedeemHistoryItem[] = result.codes
    ? result.codes.map((code) => {
        return {
          id: code.id,
          balance: code.balance,
          code: code.code,
          couponStatus: code.codeStatus,
          validTill: code.validTill,
        };
      })
    : [];

  const currentPoints = user.data ? user.data.rewardPoints : 0;

  const getRedeemCode = async () => {
    "use server";
    if (!user.data?.id) {
      toast.add({
        type: "error",
        description: "UserId Not Found",
      });
      return {
        success: false,
      };
    }
    const result = await redeemPoints(user.data.id);
    if (!result.success) {
      toast.add({
        type: "error",
        title: "Unable To Redeem",
        description: result.message,
      });
      return {
        success: false,
      };
    }

    return {
      code: result.code,
      validTill: result.validtill,
      success: result.success,
    };
  };

  return (
    <main className="mt-5 md:mt-10">
      <RewardsClient
        redeemHistory={data}
        currentPoints={currentPoints}
        goalPoints={65}
        handleRedeem={getRedeemCode}
      />
    </main>
  );
};

export default Rewards;
