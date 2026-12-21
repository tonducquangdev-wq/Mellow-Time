import { Image, Pressable, Text, View } from "react-native";

export default function ProductCart() {
  return (
    <View>
      <View>
        <Text>Nhãn</Text>
        <Image></Image>
      </View>
      <View>
        <Text>Tên</Text>
        <Text>Giá tiền</Text>
        <Pressable>
          <Text>Thêm vào giỏ hàng</Text>
        </Pressable>
        <Pressable>
          <Text>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

