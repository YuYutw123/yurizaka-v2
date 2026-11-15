import { MAX_VOTE_LIMIT, MAX_VOTE_TEXT_LENGTH, MAX_VOTE_TITLE_LENGTH, type VoteSettingError } from "@/lib/voteConfig";
import { dashboard as dashStr } from "@/lib/strings";

const errStr = dashStr.votes.errors;

/** 活動內容驗證錯誤對應的訊息 */
export function voteSettingErrorMessage(error: VoteSettingError): string {
    switch (error) {
        case "title":
            return errStr.title;
        case "titleTooLong":
            return errStr.titleTooLong(MAX_VOTE_TITLE_LENGTH);
        case "textTooLong":
            return errStr.textTooLong(MAX_VOTE_TEXT_LENGTH);
        case "voteLimit":
            return errStr.voteLimit(MAX_VOTE_LIMIT);
        case "time":
            return errStr.time;
        case "timeOrder":
            return errStr.timeOrder;
        case "bookTypes":
            return errStr.bookTypes;
    }
}
