
import { useParams } from "react-router-dom";

function BoardPage() {
    const { boardId } = useParams();

    return (
        <div style={{ padding: "40px" }}>
            <h1>Whiteboard</h1>
            <p>Board ID: {boardId}</p>
            <p>Our infinite canvas will be implemented here.</p>
        </div>
    );
}

export default BoardPage;

