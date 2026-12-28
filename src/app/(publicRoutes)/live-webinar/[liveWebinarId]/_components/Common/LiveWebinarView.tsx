"use client";
import { Button } from "@/components/ui/button";
import { WebinarWithPresenter } from "@/lib/type";
import { CtaTypeEnum } from "@prisma/client";
import {
  ParticipantView,
  useCall,
  useCallStateHooks,
  type Call,
} from "@stream-io/video-react-sdk";
import { Loader2, MessageSquare, Users } from "lucide-react";
import { useTheme } from "next-themes";
import React, { useEffect, useState } from "react";
import { Channel as StreamChannel, StreamChat } from "stream-chat";
import {
  Chat,
  Channel,
  MessageList,
  MessageInput,
  Window,
} from "stream-chat-react";
import "stream-chat-react/dist/css/v2/index.css";
import CTADialogBox from "./CTADialogBox";
import { changeWebinarStatus } from "@/actions/webinar";

import { toast } from "sonner";
import { useRouter } from "next/navigation";
import ObsDialogBox from "./ObsDialogBox";


type Props = {
  showChat: boolean;
  setShowChat: (show: boolean) => void;
  webinar: WebinarWithPresenter;
  isHost?: boolean;
  username: string;
  userId: string;
  userToken: string;
  call: Call;
};



const LiveWebinarView = ({
  showChat,
  setShowChat,
  webinar,
  isHost,
  username,
  userId,
  userToken,
  call,
}: Props) => {
  const router = useRouter();
  const { useParticipantCount, useParticipants } = useCallStateHooks();
  const participantCount = useParticipantCount();
  const participants = useParticipants();
  const hostParticipant = participants.length > 0 ? participants[0] : null;
  const hostName = hostParticipant?.name || webinar?.presenter?.name || username || "Host";
  const { resolvedTheme } = useTheme();
  const [chatClient, setChatClient] = useState<StreamChat | null>(null);
  const [channel, setChannel] = useState<StreamChannel | null>(null);
  const [watcherCount, setWatcherCount] = useState(0);
  const [chatLoading, setChatLoading] = useState(true);
  const [chatError, setChatError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(true);

  const viewCount = Math.max(participantCount, watcherCount);

  useEffect(() => {
    let didUserConnectInterrupt = false;
    let client: StreamChat | null = null;
    let connectionPromise: Promise<unknown> | null = null;

    const initChat = async () => {
      setChatLoading(true);
      setChatError(null);

      const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY;
      if (!apiKey) {
        setChatError("Stream API key is not configured.");
        setChatLoading(false);
        return;
      }

      if (!userId || !userToken) {
        setChatError("Stream user credentials are missing.");
        setChatLoading(false);
        return;
      }

      try {
        // Use a dedicated StreamChat instance per mount so React StrictMode
        // cleanup never resets a newer mount's tokenManager via setTimeout.
        client = new StreamChat(apiKey);

        connectionPromise = client.connectUser(
          {
            id: userId,
            name: username || userId,
          },
          userToken,
        );

        await connectionPromise;

        if (didUserConnectInterrupt) return;

        const chatChannel = client.channel("livestream", webinar.id, {
          name: webinar.title,
        });

        await chatChannel.watch();

        if (didUserConnectInterrupt) return;

        setChatClient(client);
        setChannel(chatChannel);
        setWatcherCount(chatChannel.state.watcher_count ?? 0);
      } catch (error) {
        console.error("Failed to initialize Stream chat:", error);
        if (!didUserConnectInterrupt) {
          setChatError(
            error instanceof Error
              ? error.message
              : "Failed to connect to chat.",
          );
        }
      } finally {
        if (!didUserConnectInterrupt) {
          setChatLoading(false);
        }
      }
    };



    initChat();

    return () => {
      didUserConnectInterrupt = true;
      setChatClient(null);
      setChannel(null);
      const clientToDisconnect = client;
      if (clientToDisconnect && connectionPromise) {
        connectionPromise
          .catch(() => undefined)
          .then(() => clientToDisconnect.disconnectUser())
          .catch((error) => {
            console.error("Failed to disconnect Stream chat user:", error);
          });
      }
    };
  }, [userId, username, userToken, webinar.id, webinar.title, retryCount]);

  useEffect(() => {
    if (!chatClient || !channel) return;

    const subscription = channel.on((event) => {
      if (String(event.type) === "open_cta_dialog" && !isHost) {
        setDialogOpen(true);
      }
      if (
        (event.type === "user.watching.start" ||
          event.type === "user.watching.stop") &&
        typeof event.watcher_count === "number"
      ) {
        setWatcherCount(event.watcher_count);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [chatClient, channel, isHost]);

  useEffect(() => {
    call.on("call.rtmp_broadcast_started", () =>{
      toast.success('Webinar Started successfully')
      router.refresh();
    })
    call.on("call.rtmp_broadcast_failed", () =>{
      toast.success('Stream failed to start. Please try again.')
    })
  }, [call, router]) 

  useEffect(() =>{
    // TODO: Start Recording 
  },[call])



  const handleCTAButtonClick = async () => {
    if (!channel) return;
    await channel.sendEvent({
      type: "open_cta_dialog",
    } as unknown as Parameters<StreamChannel["sendEvent"]>[0]);
  };


  const [loading, setLoading] = useState(false)

  const handleEndStream = async () =>{

    setLoading(true);
    try{
      call.stopLive({
        continue_recording:false,
      })
      call.endCall();

      const res = await changeWebinarStatus(webinar.id, "ENDED");
      if(!res.success){
        throw new Error(res.message);
      }
      toast.success("Webinar ended successfully");
      router.push('/')
    }catch(error){
      console.error("Error ending stream" , error);
      toast.error("Error ending stream");
    }finally{
      setLoading(false);
    }

  };



  // OBS DIALOG

  const [obsDialogBox, setObsDialogBox] = useState(false)



  const chatTheme =
    resolvedTheme === "light" ? "str-chat__theme-light" : "str-chat__theme-dark";

  return (
    <div className="flex flex-col w-full h-screen max-h-screen overflow-hidden bg-primary-foreground text-primary">
      <div className="py-2 px-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="bg-primary/15 text-muted-foreground px-3 py-1 rounded-full text-sm font-medium flex items-center">
            <span className="relative flex h-2 w-2 mr-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive animate-pulse"></span>
            </span>
            LIVE
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 bg-muted/50 text-primary px-3 py-1 rounded-full">
            <Users size={16} />
            <span className="text-sm font-medium">{viewCount}</span>
          </div>
          <button
            type="button"
            onClick={() => setShowChat(!showChat)}
            className={`px-3 py-1 rounded-full cursor-pointer text-sm flex items-center space-x-1 ${
              showChat
                ? "bg-accent-foreground text-primary-foreground"
                : "bg-accent/100 text-primary"
            }`}
          >
            <MessageSquare size={16} />
            <span>Chat</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 p-2 gap-2 overflow-hidden">
        <div className="flex-1 rounded-lg overflow-hidden border border-border flex flex-col bg-card">
          <div className="flex-1 relative overflow-hidden">
            {hostParticipant ? (
              <div className="w-full h-full">
                <ParticipantView
                  participant={hostParticipant}
                  className="w-full h-full object-cover !max-w-full"
                />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground  flex-col space-y-4">
                <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                  <Users size={40} className="text-muted-foreground" />
                </div>
                <p>Waiting for stream to start...</p>
              </div>
            )}

            {(isHost || hostName) && (
              <div className="absolute top-4 right-4 bg-card/90 text-foreground border border-border backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5 shadow-sm">
                <span className="text-accent font-semibold">Host:</span>
                <span>{hostName}</span>
              </div>
            )}
          </div>

          <div className="p-2 border-t border-border flex items-center justify-between py-2">
            <div className="flex items-center space-x-3">
              <div className="text-sm text-foreground font-medium capitalize">
                {webinar?.title}
              </div>
              <span className="text-xs text-accent">
                Hosted by <span className="text-primary font-medium">{hostName}</span>
              </span>
            </div>
            {isHost && (
              <div className="flex items-center space-x-1">

                <Button onClick={() => setObsDialogOpen(true)} variant='outline' className="mr-2">
                  Get OBS Credentials
                </Button>
                <Button onClick={handleEndStream} disabled={loading} >
                  {loading ? (
                    <>
                    <Loader2 className="animate-spin mr-2" />
                    Loading...
                    </>
                  ) : (
                    "End Stream"
                  )}

                </Button>
                <Button onClick={handleCTAButtonClick} className="text-accent cursor-pointer">
                  {webinar.ctaType === CtaTypeEnum.BOOK_A_CALL
                    ? "Book a Call"
                    : "Buy Now"}
                </Button>
              </div>
            )}
          </div>
        </div>



        {showChat && (
          <div className="w-72 shrink-0 h-full bg-primary-foreground text-primary border border-border rounded-lg overflow-hidden flex flex-col">
            <div className="py-2 px-3 border-b border-border font-medium text-primary flex items-center justify-between shrink-0">
              <span>Chat</span>
              <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-primary">
                {viewCount} viewers
              </span>
            </div>

            {chatClient && channel ? (
              <div className="flex-1 min-h-0 flex flex-col">
                <Chat client={chatClient} theme={chatTheme}>
                  <Channel channel={channel}>
                    <Window>
                      <MessageList />
                      <MessageInput />
                    </Window>
                  </Channel>
                </Chat>
              </div>
            ) : chatLoading ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 p-4 text-sm text-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-foreground" />
                <span>Connecting to chat...</span>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-foreground">
                <p>{chatError || "Chat is currently unavailable."}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setRetryCount((prev) => prev + 1)}
                >
                  Retry
                </Button>
              </div>
            )}
          </div>
        )}
      </div>


      {dialogOpen && (
        <CTADialogBox
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          webinar={webinar}
          userId={userId}
        />
      )}

      {obsDialogBox && (
        <ObsDialogBox 
        open={obsDialogBox}
        onOpenChange = {setObsDialogBox}
        rtmpURL = {`rtmps://ingess.stream-io-video.com:443/${process.env.NEXT_PUBLIC_STREAM_API_KEY}.livestream.${webinar.id}`}
        streamKey ={userToken}

        />
      )

      }


    </div>
  );
};

export default LiveWebinarView;