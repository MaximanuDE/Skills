import {useState,useEffect,useEffectEvent} from "react";declare function expensiveInit():number;declare function connect(r:string):{on(a:string,b:()=>void):void;disconnect():void};declare function notify(a:string,b:string):void;
export function C(){const [count, setCount] = useState(0);
setCount((c) => c + 1);                        // hängt vom alten Wert ab
const [data] = useState(() => expensiveInit()); // nur einmal rechnen
return null}
function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => notify("Verbunden", theme)); // liest immer das aktuelle theme

  useEffect(() => {
    const connection = connect(roomId);
    connection.on("connected", () => onConnected());
    return () => connection.disconnect();
  }, [roomId]);

  return <h1>{roomId}</h1>;
}
