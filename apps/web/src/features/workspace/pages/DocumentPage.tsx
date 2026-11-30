
import { useParams } from "react-router-dom";

function DocumentPage() {
    const { documentId } = useParams();

    return (
        <div style={{ padding: "40px" }}>
            <h1>Document Editor</h1>
            <p>Document ID: {documentId}</p>
            <p>Our Tiptap editor will be implemented here.</p>
        </div>
    );
}

export default DocumentPage;
