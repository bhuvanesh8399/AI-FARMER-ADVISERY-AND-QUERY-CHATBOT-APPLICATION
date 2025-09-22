from langchain_community.embeddings import SentenceTransformerEmbeddings
from langchain_community.vectorstores import FAISS
import os

# Import the function from our previous script
from core.data_loader import load_and_split_documents

# Define the path where the vector store will be saved
VECTOR_STORE_PATH = "vector_store/"

def create_and_save_vector_store():
    """
    Creates a vector store from the document chunks and saves it locally.
    """
    print("Loading and splitting documents...")
    # Load the document chunks from our data folder
    chunks = load_and_split_documents()

    if not chunks:
        print("No chunks were created. Aborting vector store creation.")
        return

    print("Initializing embedding model...")
    # Initialize the embedding model. This will convert our text into numerical vectors.
    # 'all-MiniLM-L6-v2' is a good, fast, and lightweight model to start with.
    embeddings = SentenceTransformerEmbeddings(model_name="all-MiniLM-L6-v2")

    print("Creating vector store from documents...")
    # Create the FAISS vector store from the document chunks and the embedding model.
    # This process can take a few minutes depending on the number of documents.
    db = FAISS.from_documents(chunks, embeddings)

    print(f"Vector store created successfully. It contains {len(chunks)} vectors.")

    # Create the directory if it doesn't exist
    os.makedirs(VECTOR_STORE_PATH, exist_ok=True)
    
    # Save the vector store locally
    db.save_local(VECTOR_STORE_PATH)
    print(f"Vector store saved locally at: {VECTOR_STORE_PATH}")

# This allows you to run this file directly to build the vector store
if __name__ == '__main__':
    create_and_save_vector_store()