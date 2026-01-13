// src/components/Icon.tsx
import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';

interface IconProps {
  name: 'add' | 'folder' | 'addImage' | 'insertDriveFile' | 'close' | 'refresh' | 'threeDots' | 'settings' | 'arrow_back' | 'logout' | 'deleteAccount' | 'check' | 'delete' | 'menu'| 'edit'| 'login'| 'person';
  size?: number;
  color?: string;
}

const icons: Record<IconProps['name'], any> = {
  add: require('../assets/icons/add.png'),
  folder: require('../assets/icons/folder-open.png'),
  addImage: require('../assets/icons/addImage.png'),
  insertDriveFile: require('../assets/icons/insert-drive-file.png'),
  close: require('../assets/icons/close.png'),
  refresh: require('../assets/icons/refresh.png'),
  threeDots: require('../assets/icons/threeDots.png'),
  settings: require('../assets/icons/settings.png'),
  arrow_back: require('../assets/icons/arrow_back.png'),
  logout: require('../assets/icons/logout.png'),
  deleteAccount: require('../assets/icons/deleteAccount.png'),
  check: require('../assets/icons/check.png'),
  delete: require('../assets/icons/delete.png'),
  menu: require('../assets/icons/menu.png'),
  edit: require('../assets/icons/edit.png'),
  login: require('../assets/icons/login.png'),
  person: require('../assets/icons/person.png'),
};

const Icon: React.FC<IconProps> = ({ name, size = 24, color }) => {
  const style: StyleProp<ImageStyle> = {
    width: size,
    height: size,
    tintColor: color,
    resizeMode: 'contain',
  };

  return <Image source={icons[name]} style={style} />;
};

export default Icon;
